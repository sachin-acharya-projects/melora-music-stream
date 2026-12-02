"""Artist catalog: lookups, listings, serialization and artist registration."""

from __future__ import annotations

import re
import uuid
from typing import TYPE_CHECKING, Any

from app.core.config import settings
from app.core.exceptions import BadRequestError, NotFoundError
from app.core.messages import Messages
from app.core.pagination import Page, page_offset
from app.features.artists.models import ArtistModel
from app.features.artists.repository import ArtistRepository
from app.features.artists.schemas import (
    ArtistDetail,
    ArtistListItem,
    ArtistMoreInfo,
    ArtistOut,
    ArtistSong,
    RecentlyPlayedSong,
)
from app.features.stats.service import StatsService
from app.features.users.models import UserRole

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.songs.models import SongModel
    from app.features.users.models import UserModel

ARTIST_NAME_SPLIT = re.compile(r"\s+(?:feat\.?|featuring|ft\.?)\s+|\s*[,&]\s*")


class ArtistNotFoundError(NotFoundError):
    default_detail = Messages.ARTIST_NOT_FOUND


class ArtistNameRequiredError(BadRequestError):
    default_detail = Messages.ARTIST_NAME_REQUIRED


def slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug or "artist"


def youtube_channel_id(artist: ArtistModel) -> str | None:
    return (artist.external_ids or {}).get("youtube_channel_id")


# -- serialization ------------------------------------------------------------
def _more_info(artist: ArtistModel) -> ArtistMoreInfo | None:
    metadata = artist.channel_metadata or {}
    if not metadata:
        return None
    return ArtistMoreInfo(
        description=artist.bio or metadata.get("description") or "",
        subscribers=metadata.get("subscribers"),
        view_count=metadata.get("view_count"),
        video_count=metadata.get("video_count"),
        country=metadata.get("country"),
        is_verified=metadata.get("is_verified"),
        handle=metadata.get("handle"),
        channel_url=metadata.get("channel_url"),
        links=metadata.get("links") or [],
    )


def _base_fields(artist: ArtistModel, current_user_id: str | None) -> dict[str, Any]:
    return {
        "id": artist.id,
        "name": artist.name,
        "slug": artist.slug,
        "thumbnail_url": artist.thumbnail_url,
        "bio": artist.bio,
        "genres": artist.genres or [],
        "monthly_listeners": artist.monthly_listeners,
        "follower_count": artist.follower_count or 0,
        "is_following": current_user_id is not None
        and any(f.id == current_user_id for f in artist.followers),
        "is_enriched": artist.enriched_at is not None,
        "entity_type": artist.entity_type or "unknown",
        "identity_status": artist.identity_status or "unverified",
        "identity_confidence": artist.identity_confidence,
        "is_from_youtube": bool(youtube_channel_id(artist)),
    }


def serialize_artist(artist: ArtistModel, *, current_user_id: str | None) -> ArtistOut:
    """Full artist payload, including admin flags and ``more_info``."""
    return ArtistOut(
        **_base_fields(artist, current_user_id),
        is_featured=bool(artist.is_featured),
        is_published=bool(artist.is_published),
        more_info=_more_info(artist),
    )


def serialize_artist_list_item(
    artist: ArtistModel,
    *,
    current_user_id: str | None,
    play_count: int | None = None,
    reason: str | None = None,
) -> ArtistListItem:
    """Slim variant for list/featured endpoints (no ``more_info`` or flags)."""
    return ArtistListItem(
        **_base_fields(artist, current_user_id),
        play_count=play_count,
        reason=reason,
    )


def song_payload(song: SongModel) -> ArtistSong:
    return ArtistSong(
        id=song.id,
        title=song.title,
        uploader=song.uploader,
        thumbnail=song.thumbnail,
        duration=song.duration,
        created_at=song.created_at.isoformat() if song.created_at else None,
    )


def library_songs(artist: ArtistModel) -> list[ArtistSong]:
    """The artist's published library songs, newest first."""
    songs = sorted(
        (song for song in artist.songs if song.is_published),
        key=lambda s: s.created_at.isoformat() if s.created_at else "",
        reverse=True,
    )
    return [song_payload(song) for song in songs]


def artist_registered(artist: ArtistModel, user_id: str, *, plays: int = 0) -> bool:
    """Whether an artist counts as registered for a user (Python-side).

    Mirrors :meth:`ArtistRepository._registered_filter`.
    """
    if plays >= settings.ARTIST_REGISTRATION_THRESHOLD:
        return True
    if youtube_channel_id(artist):
        return True
    return any(follower.id == user_id for follower in artist.followers)


class ArtistCatalogService:
    """Artist persistence, listing and detail lookups."""

    def __init__(
        self,
        db: Session,
        *,
        repository: ArtistRepository | None = None,
        stats: StatsService | None = None,
    ) -> None:
        self.db = db
        self.artists = repository or ArtistRepository(db)
        self.stats = stats or StatsService(db)

    # -- creation / linking --------------------------------------------------
    def get_or_create_artist(
        self, name: str, *, youtube_channel_id: str | None = None
    ) -> ArtistModel:
        name = name.strip()
        if not name:
            raise ArtistNameRequiredError

        if youtube_channel_id:
            db_artist = self.artists.get_by_youtube_channel_id(youtube_channel_id)
            if db_artist is not None:
                return db_artist

        db_artist = self.artists.get_by_name_ci(name)
        if db_artist is not None:
            external = dict(db_artist.external_ids or {})
            existing_channel_id = external.get("youtube_channel_id")
            if youtube_channel_id and not existing_channel_id:
                external["youtube_channel_id"] = youtube_channel_id
                db_artist.external_ids = external
                self.db.commit()
                return db_artist
            if not youtube_channel_id or existing_channel_id == youtube_channel_id:
                return db_artist
            # The name already belongs to a different channel. Keep the
            # existing artist identity and create a distinct record below.

        slug = slugify(name)
        if self.artists.slug_exists(slug):
            slug = f"{slug}-{uuid.uuid4().hex[:6]}"

        db_artist = ArtistModel(name=name, slug=slug)
        if youtube_channel_id:
            db_artist.external_ids = {
                **dict(db_artist.external_ids or {}),
                "youtube_channel_id": youtube_channel_id,
            }
        self.artists.add(db_artist)
        self.db.commit()
        self.db.refresh(db_artist)
        return db_artist

    def sync_song_artists(self, song: SongModel) -> None:
        """Parse the song uploader into artist names and link them to the song."""
        if song.artists:
            return
        uploader = (song.uploader or "").strip()
        if not uploader:
            return
        names = [part for part in ARTIST_NAME_SPLIT.split(uploader) if part.strip()]
        if not names:
            return
        song.artists = [self.get_or_create_artist(part) for part in names]
        self.db.commit()

    def register_artist_if_threshold_reached(
        self, *, song: SongModel, user_id: str
    ) -> None:
        """Materialize and link artists once the user passes the play threshold.

        Artists are never created by queue or playlist sync. They are only
        materialized (and their library songs linked) after the user has
        played songs from the same uploader at least
        :data:`settings.ARTIST_REGISTRATION_THRESHOLD` times.
        """
        uploader = (song.uploader or "").strip()
        if not uploader:
            return

        if not self.artists.name_exists_ci(uploader):
            plays = self.artists.count_user_plays_of_uploader(user_id, uploader)
            if plays < settings.ARTIST_REGISTRATION_THRESHOLD:
                return

        for uploader_song in self.artists.songs_by_uploader(uploader):
            self.sync_song_artists(uploader_song)

    # -- lookups -------------------------------------------------------------
    def get_by_id(self, artist_id: str) -> ArtistModel:
        db_artist = self.artists.get(artist_id)
        if db_artist is None:
            raise ArtistNotFoundError
        return db_artist

    def get_by_slug(self, slug: str) -> ArtistModel:
        db_artist = self.artists.get_by_slug(slug)
        if db_artist is None:
            raise ArtistNotFoundError
        return db_artist

    def get_artist_by_slug(self, slug: str, user: UserModel | None) -> ArtistDetail:
        """Artist detail with library songs.

        MusicBrainz enrichment never runs here; the router schedules it as a
        background task (see :func:`identity.enrich_artist_in_background`).
        """
        db_artist = self.get_by_slug(slug)
        if not db_artist.is_published and (user is None or user.role != UserRole.ADMIN):
            raise ArtistNotFoundError

        songs = library_songs(db_artist)
        serialized = serialize_artist(
            db_artist, current_user_id=user.id if user else None
        )
        if not serialized.thumbnail_url:
            serialized.thumbnail_url = next(
                (song.thumbnail for song in songs if song.thumbnail), None
            )
        return ArtistDetail(**dict(serialized), songs=songs)

    def get_recently_played(
        self,
        slug: str,
        user_id: str,
        *,
        limit: int = settings.ARTIST_RECENT_SONGS_LIMIT,
    ) -> list[RecentlyPlayedSong]:
        """Return the user's most recent plays of this artist's songs."""
        db_artist = self.get_by_slug(slug)
        songs_by_id = {song.id: song for song in db_artist.songs}
        if not songs_by_id:
            return []

        recent: list[RecentlyPlayedSong] = []
        seen: set[str] = set()
        for entry in self.artists.history_for_songs(user_id, songs_by_id.keys()):
            if entry.song_id in seen or entry.song_id not in songs_by_id:
                continue
            song = songs_by_id[entry.song_id]
            seen.add(entry.song_id)
            recent.append(
                RecentlyPlayedSong(
                    **dict(song_payload(song)),
                    played_at=entry.played_at.isoformat() if entry.played_at else None,
                )
            )
            if len(recent) >= limit:
                break
        return recent

    # -- listings ------------------------------------------------------------
    def get_all_artists(
        self,
        user: UserModel,
        *,
        search: str | None = None,
        sort_by: str = "follower_count",
        order: str = "desc",
        page: int = 1,
        page_size: int = 50,
        source: str | None = None,
    ) -> Page[ArtistListItem]:
        if sort_by == "plays":
            return self._get_all_artists_by_plays(
                user,
                search=search,
                order=order,
                page=page,
                page_size=page_size,
                source=source,
            )
        total, artists = self.artists.list_registered(
            user.id,
            search=search,
            source=source,
            sort_by=sort_by,
            order=order,
            offset=page_offset(page, page_size),
            limit=page_size,
        )
        return Page(
            total=total,
            items=[
                serialize_artist_list_item(artist, current_user_id=user.id)
                for artist in artists
            ],
        )

    def top_registered_artists(
        self, user_id: str, *, limit: int | None = None, source: str | None = None
    ) -> list[tuple[ArtistModel, int]]:
        """The user's most-played registered artists with their play counts."""
        if limit is None:
            top = self.stats.get_stats(user_id=user_id).top_artists
        else:
            top = self.stats.get_top_artists(user_id=user_id, limit=limit)
        if not top:
            return []
        artists_by_name = {
            (artist.name or "").lower(): artist
            for artist in self.artists.published_by_names(
                [entry.name for entry in top], source=source
            )
        }
        matched: list[tuple[ArtistModel, int]] = []
        for entry in top:
            artist = artists_by_name.get(entry.name.lower())
            if artist is None:
                continue
            if not artist_registered(artist, user_id, plays=entry.plays):
                continue
            matched.append((artist, entry.plays))
        return matched

    def _get_all_artists_by_plays(
        self,
        user: UserModel,
        *,
        search: str | None,
        order: str,
        page: int,
        page_size: int,
        source: str | None,
    ) -> Page[ArtistListItem]:
        matched = [
            (artist, plays)
            for artist, plays in self.top_registered_artists(user.id, source=source)
            if not search or search.lower() in artist.name.lower()
        ]
        if order == "asc":
            matched.reverse()

        start = page_offset(page, page_size)
        return Page(
            total=len(matched),
            items=[
                serialize_artist_list_item(
                    artist, current_user_id=user.id, play_count=plays
                )
                for artist, plays in matched[start : start + page_size]
            ],
        )

    def get_following_artists(
        self,
        user: UserModel,
        *,
        search: str | None = None,
        source: str | None = None,
    ) -> list[ArtistListItem]:
        return [
            serialize_artist_list_item(artist, current_user_id=user.id)
            for artist in self.artists.followed_by(
                user.id, search=search, source=source
            )
        ]

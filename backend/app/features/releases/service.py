"""Followed-artist release detection and notification.

The refresh step is the only thing that talks to YouTube Music: it pulls each
followed artist's albums/singles through the cached YTMusicService and upserts
them into ReleaseModel. Provider IDs are mirrored into ReleaseIdentityModel;
legacy columns remain populated for existing consumers during migration.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING, Any

from app.core.config import settings
from app.db.base import utcnow_naive
from app.features.notifications.service import NotificationService
from app.features.releases.models import ReleaseModel
from app.features.releases.repository import ARTIST_PAGE_SIZE, ReleaseRepository
from app.features.releases.schemas import ReleaseArtist, ReleaseItem, ReleasePage
from app.integrations.ytmusic.client import YTMusicService, ytmusic_service

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.artists.models import ArtistModel
    from app.features.users.models import UserModel

logger = logging.getLogger(__name__)

YOUTUBE_MUSIC = "youtube_music"


def _parse_iso_date(value: str | None) -> datetime | None:
    """Parse a YYYY-MM-DD string into a UTC datetime, or None."""
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").replace(tzinfo=UTC)
    except ValueError:
        return None


class ReleaseService:
    """Store and serve releases from followed artists."""

    def __init__(
        self,
        db: Session,
        *,
        repository: ReleaseRepository | None = None,
        catalog: YTMusicService = ytmusic_service,
    ) -> None:
        self.db = db
        self.releases = repository or ReleaseRepository(db)
        self.catalog = catalog

    # -- refresh (worker) ---------------------------------------------------
    def refresh_followed_artists(self) -> int:
        """Re-sync releases for every followed artist, one page at a time."""
        upserted = 0
        last_id = ""
        while True:
            artists = self.releases.followed_artists_page(
                after_id=last_id, limit=ARTIST_PAGE_SIZE
            )
            if not artists:
                return upserted
            for artist in artists:
                upserted += self.refresh_artist(artist)
            last_id = artists[-1].id

    def refresh_artist(self, artist: ArtistModel) -> int:
        """Upsert one artist's releases; returns rows added or updated."""
        # YouTube Music artist pages are keyed by the YTMusic artist id, which
        # can differ from the imported YouTube channel (e.g. a personal channel).
        external = artist.external_ids or {}
        channel_id = external.get("ytmusic_artist_id") or external.get(
            "youtube_channel_id"
        )
        if not channel_id:
            return 0
        # Failure-safe: returns [] when YouTube Music is unavailable.
        releases = self.catalog.artist_albums(
            channel_id, limit=settings.ARTIST_CHANNEL_PLAYLIST_LIMIT
        )
        existing = {
            release.browse_id: release
            for release in self.releases.releases_for_artist(artist.id)
        }
        count = 0
        for raw in releases:
            browse_id = raw.get("browse_id")
            if not browse_id:
                continue
            stored = existing.get(browse_id)
            if stored is None:
                stored = self._create(artist, raw)
                existing[browse_id] = stored
            else:
                self._update(stored, raw)
            self._sync_identity(stored, "browse_id", browse_id)
            self._sync_identity(
                stored, "audio_playlist_id", raw.get("audio_playlist_id")
            )
            count += 1
        self.db.commit()
        return count

    def _create(self, artist: ArtistModel, raw: dict[str, Any]) -> ReleaseModel:
        release = ReleaseModel(
            artist_id=artist.id,
            release_type=raw.get("release_type") or "album",
            title=raw.get("title") or "Untitled",
            cover_image_url=raw.get("cover_image_url"),
            release_date=_parse_iso_date(raw.get("release_date")),
            year=raw.get("year"),
            browse_id=raw.get("browse_id"),
            audio_playlist_id=raw.get("audio_playlist_id"),
        )
        self.releases.add(release)
        return release

    @staticmethod
    def _update(stored: ReleaseModel, raw: dict[str, Any]) -> None:
        stored.title = raw.get("title") or stored.title
        stored.cover_image_url = raw.get("cover_image_url") or stored.cover_image_url
        stored.release_date = (
            _parse_iso_date(raw.get("release_date")) or stored.release_date
        )
        stored.year = raw.get("year") or stored.year
        stored.release_type = raw.get("release_type") or stored.release_type
        stored.audio_playlist_id = (
            raw.get("audio_playlist_id") or stored.audio_playlist_id
        )

    def _sync_identity(
        self, release: ReleaseModel, identity_type: str, external_id: str | None
    ) -> None:
        if not external_id:
            return
        if not self.releases.has_identity(
            release.id,
            provider=YOUTUBE_MUSIC,
            identity_type=identity_type,
            external_id=str(external_id),
        ):
            self.releases.add_identity(
                release.id,
                provider=YOUTUBE_MUSIC,
                identity_type=identity_type,
                external_id=str(external_id),
            )

    # -- feed ---------------------------------------------------------------
    def get_followed_releases(
        self,
        *,
        user: UserModel,
        limit: int = settings.RELEASES_PAGE_SIZE_DEFAULT,
        offset: int = 0,
        artist_id: str | None = None,
    ) -> ReleasePage:
        """Releases from artists the user follows, newest first."""
        artist_ids = self.releases.followed_artist_ids(user.id)
        if not artist_ids:
            return ReleasePage(total=0, items=[])

        cutoff = utcnow_naive() - timedelta(days=settings.RELEASES_RECENCY_DAYS)
        total, rows = self.releases.recent_for_artists(
            artist_ids, since=cutoff, artist_id=artist_id, limit=limit, offset=offset
        )
        notified = self.releases.notified_release_ids(user.id)
        items = [
            ReleaseItem(
                id=release.id,
                artist=ReleaseArtist(
                    id=artist.id,
                    name=artist.name,
                    slug=artist.slug,
                    thumbnail=artist.thumbnail_url,
                ),
                release_type=release.release_type,
                title=release.title,
                cover_image_url=release.cover_image_url,
                release_date=(
                    release.release_date.isoformat() if release.release_date else None
                ),
                year=release.year,
                browse_id=release.browse_id,
                audio_playlist_id=release.audio_playlist_id,
                is_new=(
                    release.id not in notified
                    and release.release_date is not None
                    and release.release_date >= cutoff
                ),
            )
            for release, artist in rows
        ]
        return ReleasePage(total=total, items=items)

    def notify_new_releases(self, *, user: UserModel) -> int:
        """Create in-app notifications for unseen recent releases."""
        page = self.get_followed_releases(
            user=user, limit=settings.RELEASES_PAGE_SIZE_MAX
        )
        notifications = NotificationService(self.db)
        created = 0
        for release in page.items:
            if not release.is_new:
                continue
            artist_name = release.artist.name
            notifications.dispatch(
                user=user,
                event_type="new_release",
                title=f"New from {artist_name}",
                message=f"{artist_name} released “{release.title}”",
                data={
                    "release_id": release.id,
                    "artist_id": release.artist.id,
                    "artist_slug": release.artist.slug,
                    "album_id": release.browse_id,
                },
            )
            created += 1
        return created

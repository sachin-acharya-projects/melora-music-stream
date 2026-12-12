"""Artist discography: YTMusic catalogue import and YouTube channel caches."""

from __future__ import annotations

import logging
import time
from typing import TYPE_CHECKING, Any, TypeGuard, cast

from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.text import normalize_music_text
from app.features.artists.catalog import (
    ArtistCatalogService,
    library_songs,
    song_payload,
    youtube_channel_id,
)
from app.features.artists.fanout import fan_out
from app.features.artists.repository import ArtistRepository
from app.features.artists.schemas import ArtistAlbum, ArtistAlbums, ArtistSong
from app.features.songs.schemas import Song
from app.features.songs.service import SongService
from app.integrations.youtube.ytdlp import YouTubeError, YoutubeService, youtube_service
from app.integrations.ytmusic.client import (
    YTMusicError,
    YTMusicService,
    ytmusic_service,
)

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.artists.models import ArtistModel

logger = logging.getLogger(__name__)


def ytmusic_thumbnail(thumbnails: Any) -> str | None:  # noqa: ANN401
    """Pick the highest-resolution thumbnail URL from a YTMusic item."""
    if isinstance(thumbnails, list) and thumbnails:
        url = thumbnails[-1].get("url") if isinstance(thumbnails[-1], dict) else None
        if isinstance(url, str):
            return url
    return None


def channel_song(song: dict[str, Any]) -> ArtistSong:
    return ArtistSong(
        id=song.get("id"),
        title=song.get("title") or "Unknown Title",
        uploader=song.get("uploader") or "Unknown Artist",
        thumbnail=song.get("thumbnail") or "",
        duration=song.get("duration") or 0,
        created_at=None,
    )


def _fresh(cached: object, key: str) -> TypeGuard[dict[str, Any]]:
    return (
        isinstance(cached, dict)
        and isinstance(cached.get(key), list)
        and time.time() - float(cached.get("fetched_at") or 0)
        < settings.ARTIST_CHANNEL_CACHE_TTL_SECONDS
    )


class ArtistDiscographyService:
    """Songs and albums for an artist page, imported from YTMusic / YouTube."""

    def __init__(
        self,
        db: Session,
        *,
        repository: ArtistRepository | None = None,
        catalog: ArtistCatalogService | None = None,
        ytmusic: YTMusicService = ytmusic_service,
        youtube: YoutubeService = youtube_service,
        songs: SongService | None = None,
    ) -> None:
        self.db = db
        self.songs = songs or SongService(db)
        self.artists = repository or ArtistRepository(db)
        self.catalog = catalog or ArtistCatalogService(db, repository=self.artists)
        self.ytmusic = ytmusic
        self.youtube = youtube

    # -- YTMusic catalogue ---------------------------------------------------
    def _upsert_ytmusic_song(
        self, track: dict[str, Any], artist_name: str, artist: ArtistModel | None
    ) -> None:
        """Upsert a YTMusic track and ensure it is linked to the target artist."""
        video_id = track.get("videoId")
        if not video_id:
            return
        db_song = self.songs.upsert(
            Song(
                id=video_id,
                title=track.get("title") or "Unknown Title",
                uploader=artist_name,
                thumbnail=ytmusic_thumbnail(track.get("thumbnails")) or "",
                duration=0,
            ),
        )
        self.catalog.sync_song_artists(db_song)
        if artist is not None and all(
            existing.id != artist.id for existing in db_song.artists
        ):
            db_song.artists.append(artist)
            self.db.commit()

    def _collect_release_items(
        self, info: dict[str, Any], artist_name: str
    ) -> list[dict[str, Any]]:
        """Album + singles/EPs overview items, deduplicated by browseId."""
        items: list[dict[str, Any]] = []
        seen: set[str] = set()
        for section_name in ("albums", "singlesEPs"):
            section = info.get(section_name) or {}
            results = list(section.get("results") or [])
            browse_id = section.get("browseId")
            params = section.get("params")
            if browse_id and params:
                # The overview only lists the first few releases; the section's
                # browseId/params open the complete listing.
                try:
                    results = self.ytmusic.get_artist_albums(browse_id, params)
                except YTMusicError:
                    logger.warning(
                        "Failed to fetch more %s for artist %s",
                        section_name,
                        artist_name,
                        exc_info=True,
                    )
            for item in results:
                item_id = item.get("browseId")
                if item_id and item_id not in seen:
                    items.append(item)
                    seen.add(item_id)
        return items

    def _fetch_album(self, album: dict[str, Any]) -> dict[str, Any] | None:
        try:
            album_info = self.ytmusic.get_album(album["browseId"])
        except YTMusicError:
            logger.warning(
                "Failed to fetch YTMusic album %s", album.get("browseId"), exc_info=True
            )
            return None
        tracks = [
            {
                "videoId": track.get("videoId"),
                "title": track.get("title"),
                "thumbnails": track.get("thumbnails"),
            }
            for track in album_info.get("tracks", [])
            if track.get("videoId")
        ]
        return {
            "id": album.get("browseId"),
            "name": album.get("title") or "Untitled Album",
            "year": album.get("year"),
            "cover_image_url": ytmusic_thumbnail(album.get("thumbnails")),
            "tracks": tracks,
        }

    def sync_ytmusic_content(self, artist: ArtistModel, channel_id: str) -> None:
        """Import the artist's YTMusic top songs and albums into the library.

        YouTube Music artist channels expose no "Videos" tab, so channel-upload
        extraction returns nothing. This falls back to ytmusicapi to collect
        the top songs plus each album's tracklist, storing the album layout in
        ``channel_metadata["ytmusic_albums"]`` so it can be served offline.
        """
        try:
            info = self.ytmusic.get_artist(channel_id)
        except YTMusicError:
            logger.warning(
                "Failed to fetch YTMusic content for %s", channel_id, exc_info=True
            )
            return

        for track in info.get("songs", {}).get("results", []):
            try:
                self._upsert_ytmusic_song(track, artist.name, artist)
            except SQLAlchemyError:
                self.db.rollback()
                logger.warning(
                    "Failed to import YTMusic top song %r",
                    track.get("videoId"),
                    exc_info=True,
                )

        albums: list[dict[str, Any]] = []
        release_items = self._collect_release_items(info, artist.name)
        for result in fan_out(self._fetch_album, release_items):
            if result is None:
                continue
            for track in result["tracks"]:
                self._upsert_ytmusic_song(track, artist.name, artist)
            albums.append(
                {
                    "id": result["id"],
                    "name": result["name"],
                    "year": result["year"],
                    "cover_image_url": result["cover_image_url"],
                    "track_ids": [t["videoId"] for t in result["tracks"]],
                }
            )

        metadata = dict(artist.channel_metadata or {})
        metadata["ytmusic_albums"] = albums
        artist.channel_metadata = metadata
        self.db.commit()

    def _resolve_ytmusic_artist_channel(self, artist: ArtistModel) -> str | None:
        """Resolve an artist to an exact-name YouTube Music artist browse ID.

        Keep this separate from youtube_channel_id: the two providers expose
        different identifiers and one must never overwrite the other.
        """
        external_ids = dict(artist.external_ids or {})
        existing_id = external_ids.get("ytmusic_artist_id")
        if existing_id:
            return str(existing_id)

        ytmusic_artist_id = self.find_ytmusic_artist_id(artist.name)
        if ytmusic_artist_id is None:
            return None

        external_ids["ytmusic_artist_id"] = ytmusic_artist_id
        artist.external_ids = external_ids
        self.db.commit()
        return ytmusic_artist_id

    def find_ytmusic_artist_id(self, name: str) -> str | None:
        """Browse ID of the YouTube Music artist named exactly ``name``, if any."""
        if not name.strip():
            return None
        try:
            results = self.ytmusic.search_raw(name, result_filter="artists", limit=10)
        except YTMusicError:
            logger.warning(
                "Failed to search YouTube Music for artist %s", name, exc_info=True
            )
            return None

        target_name = normalize_music_text(name)
        if not target_name:
            return None
        match = next(
            (
                item
                for item in results
                if normalize_music_text(
                    str(item.get("artist") or item.get("title") or "")
                )
                == target_name
                and item.get("browseId")
            ),
            None,
        )
        return str(match["browseId"]) if match is not None else None

    def ensure_ytmusic_catalogue(self, artist: ArtistModel) -> bool:
        """Import top tracks and album tracks once, regardless of active UI tab."""
        if (artist.channel_metadata or {}).get("ytmusic_albums") is not None:
            return True
        ytmusic_artist_id = self._resolve_ytmusic_artist_channel(artist)
        if not ytmusic_artist_id:
            return False
        self.sync_ytmusic_content(artist, ytmusic_artist_id)
        self.db.refresh(artist)
        return (artist.channel_metadata or {}).get("ytmusic_albums") is not None

    # -- YouTube channel caches ----------------------------------------------
    def _cached_channel_uploads(
        self,
        db_artist: ArtistModel,
        channel_id: str,
        *,
        limit: int = settings.ARTIST_UPLOADS_LIMIT,
    ) -> list[dict[str, Any]]:
        """Return the channel's uploads, cached in ``channel_metadata``.

        Fetching a channel's Videos tab with yt-dlp is slow, so the result is
        stored in ``channel_metadata["uploads_cache"]`` alongside a timestamp
        and served from there until it exceeds
        :data:`settings.ARTIST_CHANNEL_CACHE_TTL_SECONDS`. A failed refresh
        falls back to the last known-good snapshot when one exists.
        """
        metadata = dict(db_artist.channel_metadata or {})
        cached = metadata.get("uploads_cache")
        if _fresh(cached, "items"):
            return cast("list[dict[str, Any]]", cached["items"])

        try:
            uploads = self.youtube.get_channel_uploads(channel_id, limit=limit)
        except YouTubeError:
            logger.warning(
                "Failed to fetch channel uploads for %s", channel_id, exc_info=True
            )
            return (
                cast("list[dict[str, Any]]", cached["items"])
                if isinstance(cached, dict) and isinstance(cached.get("items"), list)
                else []
            )

        metadata["uploads_cache"] = {"fetched_at": time.time(), "items": uploads}
        db_artist.channel_metadata = metadata
        self.db.commit()
        return uploads

    def _channel_and_library_songs(
        self,
        db_artist: ArtistModel,
        channel_id: str,
        known_ids: set[str | None],
        *,
        dedupe_uploads: bool,
    ) -> list[ArtistSong]:
        """Channel uploads then library songs not already in ``known_ids``.

        ``known_ids`` is updated in place. Stale channel-tab navigation rows
        (whose id is the channel id) are dropped from the library part.
        """
        songs: list[ArtistSong] = []
        for upload in self._cached_channel_uploads(db_artist, channel_id):
            if dedupe_uploads and upload.get("id") in known_ids:
                continue
            songs.append(channel_song(upload))
            known_ids.add(upload.get("id"))
        for song in library_songs(db_artist):
            if song.id == channel_id or song.id in known_ids:
                continue
            songs.append(song)
            known_ids.add(song.id)
        return songs

    def get_artist_songs(self, slug: str) -> list[ArtistSong]:
        db_artist = self.catalog.get_by_slug(slug)
        # Resolve and synchronize the music catalogue from Songs as well as Albums.
        self.ensure_ytmusic_catalogue(db_artist)
        self.db.refresh(db_artist)
        if (db_artist.channel_metadata or {}).get("ytmusic_albums") is not None:
            return library_songs(db_artist)

        channel_id = youtube_channel_id(db_artist)
        if channel_id:
            return self._channel_and_library_songs(
                db_artist, channel_id, set(), dedupe_uploads=False
            )
        return library_songs(db_artist)

    @staticmethod
    def _stored_ytmusic_albums(db_artist: ArtistModel) -> ArtistAlbums:
        """Build albums from a previously imported YTMusic layout."""
        stored = (db_artist.channel_metadata or {}).get("ytmusic_albums") or []
        songs_by_id = {song.id: song for song in db_artist.songs}
        return ArtistAlbums(
            albums=[
                ArtistAlbum(
                    id=album.get("id"),
                    name=album.get("name") or "Untitled Album",
                    cover_image_url=album.get("cover_image_url"),
                    songs=[
                        song_payload(songs_by_id[track_id])
                        for track_id in album.get("track_ids") or []
                        if track_id in songs_by_id
                    ],
                )
                for album in stored
            ]
        )

    def get_artist_albums(self, slug: str) -> ArtistAlbums:
        """Return songs grouped into albums.

        For artists linked to a YouTube channel the channel's playlists are
        surfaced as albums, plus a "Singles" bucket for anything else. Artists
        imported from YouTube Music serve their stored album layout. Library
        artists are grouped into a single "Singles" bucket.
        """
        db_artist = self.catalog.get_by_slug(slug)
        self.ensure_ytmusic_catalogue(db_artist)
        self.db.refresh(db_artist)
        if (db_artist.channel_metadata or {}).get("ytmusic_albums") is not None:
            return self._stored_ytmusic_albums(db_artist)

        channel_id = youtube_channel_id(db_artist)
        if not channel_id:
            return ArtistAlbums(
                albums=[
                    ArtistAlbum(
                        id=None,
                        name="Singles",
                        cover_image_url=None,
                        songs=library_songs(db_artist),
                    )
                ]
            )

        metadata = dict(db_artist.channel_metadata or {})
        cached = metadata.get("albums_cache")
        if _fresh(cached, "albums"):
            return ArtistAlbums.model_validate({"albums": cached["albums"]})

        try:
            playlists = self.youtube.get_channel_playlists(
                channel_id, limit=settings.ARTIST_CHANNEL_PLAYLIST_LIMIT
            )
        except YouTubeError:
            logger.warning(
                "Failed to fetch channel playlists for %s", channel_id, exc_info=True
            )
            playlists = []

        albums = fan_out(self._fetch_playlist_album, playlists)
        known_ids = {song.id for album in albums for song in album.songs}
        singles = self._channel_and_library_songs(
            db_artist, channel_id, known_ids, dedupe_uploads=True
        )
        if singles:
            albums.append(
                ArtistAlbum(
                    id=None, name="Singles", cover_image_url=None, songs=singles
                )
            )

        for album in albums:
            if not album.cover_image_url and album.songs:
                album.cover_image_url = album.songs[0].thumbnail or None

        result = ArtistAlbums(albums=albums)
        metadata["albums_cache"] = {
            "fetched_at": time.time(),
            "albums": result.model_dump()["albums"],
        }
        db_artist.channel_metadata = metadata
        self.db.commit()
        return result

    def _fetch_playlist_album(self, playlist: dict[str, Any]) -> ArtistAlbum:
        try:
            songs = self.youtube.get_playlist_songs(
                playlist["id"], limit=settings.ARTIST_PLAYLIST_SONGS_LIMIT
            )
        except YouTubeError:
            logger.warning(
                "Failed to fetch playlist songs for %s",
                playlist.get("id"),
                exc_info=True,
            )
            songs = []
        return ArtistAlbum.model_validate(
            {
                **playlist,
                "cover_image_url": playlist.get("cover_image_url"),
                "songs": [channel_song(s) for s in songs],
            }
        )

"""Search YouTube channels and import them as artists."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.exceptions import BadRequestError, UpstreamError
from app.core.messages import Messages
from app.core.pagination import Page
from app.features.artists.catalog import ArtistCatalogService
from app.features.artists.channels import normalize_channel_id
from app.features.artists.discography import ArtistDiscographyService
from app.features.artists.repository import ArtistRepository
from app.features.artists.schemas import (
    YouTubeArtistImportResult,
    YouTubeChannelResult,
)
from app.features.songs.schemas import Song
from app.features.songs.service import SongService
from app.integrations.youtube.ytdlp import YouTubeError, YoutubeService, youtube_service

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.artists.schemas import YouTubeArtistImport

logger = logging.getLogger(__name__)


class InvalidChannelIdError(BadRequestError):
    default_detail = Messages.INVALID_YOUTUBE_CHANNEL_ID


class NotAMusicArtistError(BadRequestError):
    """The channel is a plain or podcast channel, not a music artist."""

    default_detail = Messages.NOT_A_MUSIC_ARTIST


class YouTubeArtistService:
    """Search and import YouTube channels as artists."""

    def __init__(
        self,
        db: Session,
        *,
        repository: ArtistRepository | None = None,
        catalog: ArtistCatalogService | None = None,
        discography: ArtistDiscographyService | None = None,
        songs: SongService | None = None,
        youtube: YoutubeService = youtube_service,
    ) -> None:
        self.db = db
        self.artists = repository or ArtistRepository(db)
        self.catalog = catalog or ArtistCatalogService(db, repository=self.artists)
        self.songs = songs or SongService(db)
        self.youtube = youtube
        self.discography = discography or ArtistDiscographyService(
            db,
            repository=self.artists,
            catalog=self.catalog,
            youtube=youtube,
            songs=self.songs,
        )

    def search(
        self, *, query: str, limit: int = settings.ARTIST_SEARCH_LIMIT
    ) -> Page[YouTubeChannelResult]:
        try:
            channels = self.youtube.search_artists(query, limit=limit)
        except YouTubeError:
            logger.warning("YouTube artist search failed for %r", query, exc_info=True)
            raise UpstreamError from None
        items: list[YouTubeChannelResult] = []
        for channel in channels:
            channel_id = channel["channel_id"]
            library_artist = self.artists.get_by_youtube_channel_id(channel_id)
            items.append(
                YouTubeChannelResult(
                    channel_id=channel_id,
                    name=channel["name"],
                    thumbnail=channel["thumbnail"],
                    subscribers=channel["subscribers"],
                    url=channel["url"],
                    is_in_library=library_artist is not None,
                    artist_slug=library_artist.slug if library_artist else None,
                )
            )
        return Page(total=len(items), items=items)

    def _is_music_artist(self, channel_id: str, name: str) -> bool:
        """Keep plain and podcast channels out of the catalog.

        A channel qualifies if its own page is a YouTube Music artist page, or
        if an artist with exactly its name exists on YouTube Music (an artist
        may import a personal channel whose page isn't the artist page).
        """
        is_artist = self.discography.ytmusic.is_artist_page(channel_id)
        if is_artist is None:
            # YouTube Music unreachable: don't block imports on an outage.
            return True
        if is_artist:
            return True
        return self.discography.find_ytmusic_artist_id(name) is not None

    def import_artist(self, data: YouTubeArtistImport) -> YouTubeArtistImportResult:
        channel_id = normalize_channel_id(data.channel_id)
        if not channel_id:
            raise InvalidChannelIdError
        # Re-importing an artist already in the catalog is always allowed.
        if self.artists.get_by_youtube_channel_id(
            channel_id
        ) is None and not self._is_music_artist(channel_id, data.name):
            raise NotAMusicArtistError

        db_artist = self.catalog.get_or_create_artist(
            data.name, youtube_channel_id=channel_id
        )

        metadata: dict[str, Any]
        try:
            metadata = self.youtube.get_channel_metadata(channel_id)
        except YouTubeError:
            logger.warning(
                "Failed to resolve channel metadata for %s", channel_id, exc_info=True
            )
            metadata = {}

        if metadata.get("thumbnail"):
            db_artist.thumbnail_url = metadata["thumbnail"]
        elif not db_artist.thumbnail_url and data.thumbnail:
            db_artist.thumbnail_url = data.thumbnail

        if metadata.get("description") and not db_artist.bio:
            db_artist.bio = metadata["description"]

        if metadata:
            db_artist.channel_metadata = {
                "subscribers": metadata.get("subscribers"),
                "view_count": metadata.get("view_count"),
                "video_count": metadata.get("video_count"),
                "country": metadata.get("country"),
                "is_verified": metadata.get("is_verified"),
                "handle": metadata.get("handle"),
                "channel_url": metadata.get("channel_url"),
                "description": metadata.get("description") or "",
                "links": metadata.get("links") or [],
            }

        self.db.commit()

        try:
            uploads = self.youtube.get_channel_uploads(
                channel_id, limit=settings.ARTIST_CHANNEL_SONG_LIMIT
            )
        except YouTubeError:
            logger.warning(
                "Failed to fetch channel songs for %s", channel_id, exc_info=True
            )
            uploads = []

        for upload in uploads:
            try:
                db_song = self.songs.upsert(Song(**upload))
                self.catalog.sync_song_artists(db_song)
            except (ValidationError, SQLAlchemyError):
                self.db.rollback()
                logger.warning(
                    "Failed to upsert channel song %r", upload.get("id"), exc_info=True
                )

        # Resolve the separate YouTube Music artist identity. If there is no
        # exact music-artist match, retain the channel uploads imported above.
        self.discography.ensure_ytmusic_catalogue(db_artist)

        self.db.refresh(db_artist)
        return YouTubeArtistImportResult(slug=db_artist.slug, id=db_artist.id)

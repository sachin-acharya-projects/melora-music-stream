"""Album library: favoriting and detail lookups for YouTube Music albums."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from app.core.exceptions import NotFoundError
from app.features.albums.models import AlbumModel
from app.features.albums.repository import AlbumRepository
from app.features.albums.schemas import (
    AlbumDetail,
    AlbumResponse,
    AlbumWithRelease,
    FavoriteAlbum,
)
from app.features.songs.schemas import SongOut
from app.integrations.ytmusic.client import YTMusicService, ytmusic_service

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.albums.schemas import AlbumFavoriteCreate

logger = logging.getLogger(__name__)

ALBUM_TRACK_LIMIT = 50


class AlbumNotFoundError(NotFoundError):
    default_detail = "Album not found"


class AlbumNotFavoritedError(NotFoundError):
    default_detail = "Album not in favorites"


class AlbumService:
    """Save albums to a user's library and serve their metadata + tracks."""

    def __init__(
        self,
        db: Session,
        *,
        repository: AlbumRepository | None = None,
        catalog: YTMusicService = ytmusic_service,
    ) -> None:
        self.db = db
        self.albums = repository or AlbumRepository(db)
        self.catalog = catalog

    def favorite(
        self, *, user_id: str, browse_id: str, payload: AlbumFavoriteCreate | None
    ) -> AlbumWithRelease:
        """Add an album to the user's favorites, creating the album row if new."""
        album = self.albums.get_by_browse_id(browse_id)
        if album is None:
            album = AlbumModel(browse_id=browse_id)
            self.albums.add(album)

        if payload is not None:
            album.title = payload.title or album.title
            album.artist_name = payload.artist_name or album.artist_name
            if payload.year:
                album.year = payload.year
            if payload.thumbnail_url:
                album.thumbnail_url = payload.thumbnail_url
            if payload.audio_playlist_id:
                album.audio_playlist_id = payload.audio_playlist_id
        if not album.title:
            album.title = "Untitled"

        # Link the saved album to an existing canonical release only when the
        # provider browse ID identifies exactly one release. Never guess from
        # a title or artist display name, and never create duplicate releases.
        if album.release_id is None:
            album.release_id = self.albums.unique_release_id(browse_id, album.artist_id)

        # Flush so the generated id is available for the favorites link.
        self.db.flush()
        if not self.albums.is_favorite(user_id, album.id):
            self.albums.add_favorite(user_id, album.id)
        self.db.commit()
        self.db.refresh(album)
        return AlbumWithRelease.model_validate(album)

    def unfavorite(self, *, user_id: str, browse_id: str) -> None:
        album = self.albums.get_by_browse_id(browse_id)
        removed = album is not None and self.albums.remove_favorite(user_id, album.id)
        self.db.commit()
        if not removed:
            raise AlbumNotFavoritedError

    def list_favorites(self, *, user_id: str) -> list[FavoriteAlbum]:
        return [
            FavoriteAlbum(
                album=AlbumResponse.model_validate(album), favorited_at=favorited_at
            )
            for album, favorited_at in self.albums.list_favorites(user_id)
        ]

    def get_detail(self, *, user_id: str | None, browse_id: str) -> AlbumDetail:
        album = self.albums.get_by_browse_id(browse_id)
        if album is None:
            raise AlbumNotFoundError

        # The ytmusic helpers are failure-safe and return [] on provider errors.
        tracks = []
        if album.audio_playlist_id:
            tracks = self.catalog.playlist_songs(
                album.audio_playlist_id, limit=ALBUM_TRACK_LIMIT
            )
        if not tracks:
            tracks = self.catalog.browse_album_songs(browse_id, limit=ALBUM_TRACK_LIMIT)

        return AlbumDetail(
            album=AlbumWithRelease.model_validate(album),
            tracks=[SongOut.model_validate(track) for track in tracks],
            is_favorite=(
                user_id is not None and self.albums.is_favorite(user_id, album.id)
            ),
        )

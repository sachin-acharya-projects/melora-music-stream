"""Import YouTube playlists (or single videos) into a Melora playlist."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from pydantic import HttpUrl, ValidationError

from app.core.exceptions import BadRequestError, NotFoundError, UpstreamError
from app.core.messages import Messages
from app.features.playlists.access import (
    PlaylistNotFoundError,
    ensure_can_import,
)
from app.features.playlists.models import PlaylistModel
from app.features.playlists.repository import PlaylistRepository
from app.features.playlists.schemas import PlaylistImported, is_youtube_url
from app.features.playlists.songs import PlaylistSongService
from app.features.songs.models import SongModel
from app.features.songs.repository import SongRepository
from app.features.songs.schemas import Song
from app.integrations.youtube.ytdlp import YouTubeError, YoutubeService, youtube_service

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.playlists.schemas import PlaylistImport
    from app.features.users.models import UserModel

logger = logging.getLogger(__name__)

PLAYLIST_SOURCE_URL_UNSUPPORTED = "This playlist's source URL is not a YouTube link"


class PlaylistImportService:
    """Copy the videos of a YouTube playlist into a Melora playlist."""

    def __init__(
        self,
        db: Session,
        *,
        repository: PlaylistRepository | None = None,
        youtube: YoutubeService = youtube_service,
    ) -> None:
        self.db = db
        self.playlists = repository or PlaylistRepository(db)
        self.youtube = youtube
        self.songs = PlaylistSongService(db, repository=self.playlists)
        self.song_repo = SongRepository(db)

    def import_playlist(
        self, data: PlaylistImport, user: UserModel
    ) -> PlaylistImported:
        """Import into the playlist named by ``data.id`` or ``data.name``."""
        return self._import(
            str(data.url), user=user, playlist_id=data.id, name=data.name
        )

    def sync_playlist(self, *, playlist_id: str, user: UserModel) -> PlaylistImported:
        """Re-import from a playlist's stored source URL, adding new songs."""
        playlist = self.playlists.get(playlist_id)
        if playlist is None:
            raise PlaylistNotFoundError
        ensure_can_import(playlist, user)
        if not playlist.source_url:
            raise BadRequestError(Messages.PLAYLIST_SOURCE_URL_NOT_SET)
        # Rows saved before import URLs were validated may hold anything.
        try:
            source = HttpUrl(playlist.source_url)
        except ValidationError:
            raise BadRequestError(PLAYLIST_SOURCE_URL_UNSUPPORTED) from None
        if not is_youtube_url(source):
            raise BadRequestError(PLAYLIST_SOURCE_URL_UNSUPPORTED)
        return self._import(playlist.source_url, user=user, playlist_id=playlist_id)

    def _import(
        self,
        url: str,
        *,
        user: UserModel,
        playlist_id: str | None = None,
        name: str | None = None,
    ) -> PlaylistImported:
        try:
            songs_data = self.youtube.extract_playlist_info(url)
        except YouTubeError:
            logger.warning("Playlist import extraction failed", exc_info=True)
            raise UpstreamError(Messages.PLAYLIST_IMPORT_FAILED) from None
        if not songs_data:
            raise BadRequestError(Messages.PLAYLIST_IMPORT_FAILED)

        playlist = self._get_or_create_target(user, playlist_id=playlist_id, name=name)
        playlist.source_url = url
        self.db.flush()

        # De-duplicate by video id (YouTube playlists may repeat videos) and
        # skip malformed entries that failed to resolve an id.
        songs_by_id: dict[str, Song] = {}
        for entry in songs_data:
            song_id = entry.get("id")
            if not song_id:
                continue
            songs_by_id[song_id] = Song(
                id=song_id,
                title=entry.get("title") or "Unknown Title",
                uploader=entry.get("uploader") or "Unknown Artist",
                thumbnail=entry.get("thumbnail") or "",
                duration=entry.get("duration") or 0,
            )

        current_song_ids = {str(s.id) for s in playlist.songs}
        new_songs = [
            song
            for song_id, song in songs_by_id.items()
            if song_id not in current_song_ids
        ]

        if new_songs:
            existing = {
                song.id: song for song in self.song_repo.by_ids(list(songs_by_id))
            }
            for song in new_songs:
                db_song = existing.get(song.id)
                if db_song is None:
                    db_song = SongModel(
                        id=song.id,
                        title=song.title,
                        uploader=song.uploader,
                        thumbnail=song.thumbnail,
                        duration=song.duration,
                    )
                    self.song_repo.add(db_song)
                    existing[song.id] = db_song
                self.songs.append_song(playlist, db_song)
            self.db.commit()

        return PlaylistImported(
            message="Imported", count=len(new_songs), playlist_id=playlist.id
        )

    def _get_or_create_target(
        self, user: UserModel, *, playlist_id: str | None, name: str | None
    ) -> PlaylistModel:
        if playlist_id:
            playlist = self.playlists.get(playlist_id)
            if playlist is None:
                raise NotFoundError(Messages.PLAYLIST_NOT_FOUND_BY_ID)
            ensure_can_import(playlist, user)
            return playlist

        if name:
            playlist = self.playlists.get_owned_by_name(user.id, name)
            if playlist is None:
                playlist = PlaylistModel(name=name, user_id=user.id)
                self.playlists.add(playlist)
                self.db.commit()
                self.db.refresh(playlist)
            else:
                ensure_can_import(playlist, user)
            return playlist

        raise BadRequestError(Messages.PLAYLIST_ID_OR_NAME_REQUIRED)

"""Playlist membership: adding, removing and ordering songs."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.exceptions import BadRequestError, NotFoundError
from app.core.messages import Messages
from app.features.playlists.access import (
    PlaylistNotFoundError,
    ensure_can_edit,
)
from app.features.playlists.models import PlaylistModel
from app.features.playlists.repository import PlaylistRepository
from app.features.playlists.schemas import (
    MessageResponse,
    PlaylistReordered,
    SongAdded,
    SongsAdded,
)
from app.features.songs.repository import SongRepository
from app.features.songs.service import SongService

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.songs.models import SongModel
    from app.features.songs.schemas import Song
    from app.features.users.models import UserModel


class PlaylistSongService:
    """Mutate the songs of a playlist the user may edit."""

    def __init__(
        self, db: Session, *, repository: PlaylistRepository | None = None
    ) -> None:
        self.db = db
        self.playlists = repository or PlaylistRepository(db)
        self.song_repo = SongRepository(db)

    def add_song_to_playlist(
        self, *, playlist_id_or_name: str, song: Song, user: UserModel
    ) -> SongAdded:
        """Add a song, creating the playlist (by name) if it doesn't exist."""
        playlist = self._resolve_playlist(playlist_id_or_name, user=user)
        db_song = SongService(self.db).upsert(song)

        if str(db_song.id) not in {str(s.id) for s in playlist.songs}:
            self.append_song(playlist, db_song)
            self.db.commit()
            return SongAdded(message="Song added", playlist_id=playlist.id)
        return SongAdded(message="Song already in playlist", playlist_id=playlist.id)

    def add_songs_bulk_to_playlist(
        self, *, playlist_id_or_name: str, songs: list[Song], user: UserModel
    ) -> SongsAdded:
        """Add several songs, creating the playlist (by name) if needed."""
        playlist = self._resolve_playlist(playlist_id_or_name, user=user)

        added_count = 0
        current_song_ids = {str(s.id) for s in playlist.songs}
        for song in songs:
            db_song = SongService(self.db).upsert(song)
            if str(db_song.id) not in current_song_ids:
                self.append_song(playlist, db_song)
                current_song_ids.add(str(db_song.id))
                added_count += 1

        self.db.commit()
        return SongsAdded(
            message=f"{added_count} songs added",
            playlist_id=playlist.id,
            count=added_count,
        )

    def remove_song_from_playlist(
        self, *, playlist_id: str, song_id: str, user: UserModel
    ) -> MessageResponse:
        """Owner, admin, or editor collaborator."""
        playlist = self._get_or_404(playlist_id)
        ensure_can_edit(playlist, user)

        db_song = self.song_repo.get(song_id)
        if db_song is None or str(db_song.id) not in {
            str(s.id) for s in playlist.songs
        }:
            raise NotFoundError(Messages.SONG_NOT_FOUND_IN_PLAYLIST)

        playlist.songs.remove(db_song)
        self.db.commit()
        return MessageResponse(message="Song removed from playlist")

    def reorder_songs(
        self, *, playlist_id: str, song_ids: list[str], user: UserModel
    ) -> PlaylistReordered:
        """Persist a custom order. ``song_ids`` must list every song exactly once."""
        playlist = self._get_or_404(playlist_id)
        ensure_can_edit(playlist, user)

        if len(song_ids) != len(set(song_ids)):
            raise BadRequestError(Messages.PLAYLIST_ORDER_HAS_DUPLICATES)
        if set(song_ids) != {str(s.id) for s in playlist.songs}:
            raise BadRequestError(Messages.PLAYLIST_ORDER_MUST_MATCH_ALL_SONGS)

        for position, song_id in enumerate(song_ids):
            self.playlists.set_position(playlist_id, song_id, position)
        self.db.commit()
        return PlaylistReordered(message="Playlist reordered", count=len(song_ids))

    def append_song(self, playlist: PlaylistModel, song: SongModel) -> None:
        """Append a song at the end of the playlist's custom ordering (no commit)."""
        max_position = self.playlists.max_position(playlist.id)
        next_position = (max_position if max_position is not None else -1) + 1
        playlist.songs.append(song)
        self.db.flush()
        self.playlists.set_position(playlist.id, song.id, next_position)

    def _get_or_404(self, playlist_id: str) -> PlaylistModel:
        playlist = self.playlists.get(playlist_id)
        if playlist is None:
            raise PlaylistNotFoundError
        return playlist

    def _resolve_playlist(
        self, playlist_id_or_name: str, *, user: UserModel
    ) -> PlaylistModel:
        """Resolve by id, then by name; create by name when neither matches."""
        playlist = self.playlists.get(playlist_id_or_name)
        if playlist is None:
            playlist = self.playlists.get_owned_by_name(user.id, playlist_id_or_name)

        if playlist is None:
            playlist = PlaylistModel(name=playlist_id_or_name, user_id=user.id)
            self.playlists.add(playlist)
            self.db.commit()
            self.db.refresh(playlist)
        else:
            ensure_can_edit(playlist, user)
        return playlist

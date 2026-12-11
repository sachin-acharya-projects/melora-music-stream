"""Per-user playback state: last song, queue, recents and last playlist."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.features.playback_state.models import PlaybackStateModel
from app.features.playback_state.repository import PlaybackStateRepository
from app.features.playback_state.schemas import PlaybackStateOut, QueuedSong
from app.features.songs.models import SongModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.playback_state.schemas import PlaybackState
    from app.features.songs.schemas import Song


class PlaybackService:
    """Store and restore a user's playback state."""

    def __init__(
        self, db: Session, *, repository: PlaybackStateRepository | None = None
    ) -> None:
        self.db = db
        self.states = repository or PlaybackStateRepository(db)

    def get_playback_state(self, *, user_id: str) -> PlaybackStateOut:
        state = self.states.get_for_user(user_id)
        if state is None:
            return PlaybackStateOut()
        return PlaybackStateOut(
            last_song_id=state.last_song_id,
            current_queue=self._resolve_song_ids(state.current_queue),
            recent_songs=self._resolve_song_ids(state.recent_songs),
            last_playlist_id=state.last_playlist_id,
        )

    def upsert_playback_state(self, *, user_id: str, data: PlaybackState) -> None:
        # The same song can appear in both the queue and recent songs (or twice
        # in a queue). De-duplicate by id up front: upserting a duplicate in the
        # same session would insert two rows for one primary key.
        seen: set[str] = set()
        for song in data.current_queue + data.recent_songs:
            if song.id not in seen:
                seen.add(song.id)
                self._upsert_song_if_needed(song)
        self.db.commit()

        queue_ids = [s.id for s in data.current_queue]
        recent_ids = [s.id for s in data.recent_songs]

        state = self.states.get_for_user(user_id)
        if state is None:
            self.states.add(
                PlaybackStateModel(
                    user_id=user_id,
                    last_song_id=data.last_song_id,
                    current_queue=queue_ids,
                    recent_songs=recent_ids,
                    last_playlist_id=data.last_playlist_id,
                )
            )
        else:
            state.last_song_id = data.last_song_id
            state.current_queue = queue_ids
            state.recent_songs = recent_ids
            state.last_playlist_id = data.last_playlist_id
        self.db.commit()

    def _resolve_song_ids(self, song_ids: list[str]) -> list[QueuedSong]:
        """Resolve ids to songs, keeping order and dropping unknown ids."""
        if not song_ids:
            return []
        songs = {s.id: s for s in self.states.songs_by_ids(song_ids)}
        return [
            QueuedSong(
                id=song_id,
                title=songs[song_id].title,
                uploader=songs[song_id].uploader,
                thumbnail=songs[song_id].thumbnail,
                duration=songs[song_id].duration,
                created_at=songs[song_id].created_at.isoformat()
                if songs[song_id].created_at
                else None,
            )
            for song_id in song_ids
            if song_id in songs
        ]

    def _upsert_song_if_needed(self, song: Song) -> None:
        """Create a missing song record, or fill gaps in an existing one.

        The payload is client-controlled and songs are shared by every user,
        so existing values are never overwritten, only missing ones (empty or
        zero) are filled. That still heals durations recorded as zero by older
        sources. Artists are intentionally not synced here: playing from a
        search queue must not register every channel that merely appears in
        results.
        """
        db_song = self.states.get_song(song.id)
        if db_song is None:
            self.states.add_song(
                SongModel(
                    id=song.id,
                    title=song.title,
                    uploader=song.uploader,
                    thumbnail=song.thumbnail,
                    duration=song.duration,
                )
            )
            return

        dirty = False
        for field in ("title", "uploader", "thumbnail", "duration"):
            value = getattr(song, field)
            if value and not getattr(db_song, field):
                setattr(db_song, field, value)
                dirty = True
        if dirty:
            self.db.flush()

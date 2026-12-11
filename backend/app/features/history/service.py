"""Listening history: recording plays and paging through them."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.exceptions import NotFoundError
from app.core.messages import Messages
from app.core.pagination import page_offset
from app.db.base import utcnow
from app.features.artists.catalog import ArtistCatalogService
from app.features.history.models import ListeningHistoryModel
from app.features.history.repository import HistoryRepository
from app.features.history.schemas import (
    HistoryEntry,
    HistoryPage,
    HistorySong,
    RecentlyPlayedPage,
)
from app.features.songs.service import SongService
from app.features.stats.service import StatsService

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session

    from app.features.history.schemas import HistoryRecordCreate
    from app.features.songs.models import SongModel
    from app.features.stats.schemas import UserStats


class HistoryEntryNotFoundError(NotFoundError):
    default_detail = Messages.HISTORY_ENTRY_NOT_FOUND


def _song(song_id: str | None, song: SongModel | None) -> HistorySong | None:
    if song is None:
        return None
    return HistorySong(
        id=song.id or str(song_id),
        title=song.title,
        uploader=song.uploader,
        thumbnail=song.thumbnail,
        duration=song.duration,
    )


class HistoryService:
    """Listening history recording and aggregation."""

    def __init__(
        self, db: Session, *, repository: HistoryRepository | None = None
    ) -> None:
        self.db = db
        self.history = repository or HistoryRepository(db)

    def record_listen(self, *, user_id: str, data: HistoryRecordCreate) -> HistoryEntry:
        db_song = SongService(self.db).upsert(data.song)
        entry = ListeningHistoryModel(
            user_id=user_id,
            song_id=db_song.id,
            played_at=data.played_at or utcnow(),
            play_duration=data.play_duration,
            context_playlist_id=data.context_playlist_id,
        )
        self.history.add(entry)
        self.db.commit()
        self.db.refresh(entry)
        ArtistCatalogService(self.db).register_artist_if_threshold_reached(
            song=db_song, user_id=user_id
        )
        return self._entry(entry)

    def update_play_duration(
        self, *, entry_id: str, user_id: str, play_duration: int | None
    ) -> HistoryEntry:
        entry = self.history.get_for_user(entry_id, user_id)
        if entry is None:
            raise HistoryEntryNotFoundError
        entry.play_duration = play_duration
        self.db.commit()
        self.db.refresh(entry)
        return self._entry(entry)

    def get_history(
        self, *, user_id: str, page: int = 1, page_size: int = 50
    ) -> HistoryPage:
        total, entries = self.history.page(
            user_id, offset=page_offset(page, page_size), limit=page_size
        )
        songs = self.history.songs([e.song_id for e in entries if e.song_id])
        return HistoryPage(
            total=total,
            items=[self._entry(e, songs.get(e.song_id or "")) for e in entries],
        )

    def get_recent(self, *, user_id: str, limit: int = 50) -> list[HistoryEntry]:
        """Most recent plays, one per song."""
        _, rows = self.history.latest_per_song(user_id, offset=0, limit=limit)
        return self._rows(rows)

    def get_recently_played(
        self, *, user_id: str, page: int = 1, page_size: int = 50
    ) -> RecentlyPlayedPage:
        total, rows = self.history.latest_per_song(
            user_id, offset=page_offset(page, page_size), limit=page_size
        )
        return RecentlyPlayedPage(
            total=total, page=page, page_size=page_size, items=self._rows(rows)
        )

    def get_stats(self, *, user_id: str) -> UserStats:
        return StatsService(self.db).get_stats(user_id=user_id)

    def _rows(self, rows: list[tuple[str, str, datetime]]) -> list[HistoryEntry]:
        songs = self.history.songs([song_id for _, song_id, _ in rows])
        return [
            HistoryEntry(
                id=entry_id,
                played_at=played_at.isoformat() if played_at else None,
                song=_song(song_id, songs.get(song_id)),
            )
            for entry_id, song_id, played_at in rows
        ]

    def _entry(
        self, entry: ListeningHistoryModel, song: SongModel | None = None
    ) -> HistoryEntry:
        if song is None and entry.song_id:
            song = self.history.songs([entry.song_id]).get(entry.song_id)
        return HistoryEntry(
            id=entry.id,
            played_at=entry.played_at.isoformat() if entry.played_at else None,
            play_duration=entry.play_duration,
            context_playlist_id=entry.context_playlist_id,
            song=_song(entry.song_id, song),
        )

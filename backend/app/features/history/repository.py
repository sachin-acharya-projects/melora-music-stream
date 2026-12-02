"""Listening history persistence."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import func

from app.features.history.models import ListeningHistoryModel
from app.features.songs.models import SongModel

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session


class HistoryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, entry: ListeningHistoryModel) -> None:
        self.db.add(entry)

    def get_for_user(self, entry_id: str, user_id: str) -> ListeningHistoryModel | None:
        return (
            self.db.query(ListeningHistoryModel)
            .filter(
                ListeningHistoryModel.id == entry_id,
                ListeningHistoryModel.user_id == user_id,
            )
            .first()
        )

    def page(
        self, user_id: str, *, offset: int, limit: int
    ) -> tuple[int, list[ListeningHistoryModel]]:
        base = self.db.query(ListeningHistoryModel).filter(
            ListeningHistoryModel.user_id == user_id
        )
        total = base.count()
        entries = (
            base.order_by(ListeningHistoryModel.played_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        return total, entries

    def latest_per_song(
        self, user_id: str, *, offset: int, limit: int
    ) -> tuple[int, list[tuple[str, str, datetime]]]:
        """(total distinct songs, page of (entry id, song id, last played_at)).

        Each song appears once, at its most recent play, newest first. Runs
        in SQL so a long history is never loaded into memory.
        """
        last_played = func.max(ListeningHistoryModel.played_at).label("last_played")
        latest = (
            self.db.query(ListeningHistoryModel.song_id, last_played)
            .filter(
                ListeningHistoryModel.user_id == user_id,
                ListeningHistoryModel.song_id.isnot(None),
            )
            .group_by(ListeningHistoryModel.song_id)
            .subquery()
        )
        total = self.db.query(func.count()).select_from(latest).scalar() or 0
        rows = (
            self.db.query(
                func.max(ListeningHistoryModel.id),
                ListeningHistoryModel.song_id,
                latest.c.last_played,
            )
            .join(
                latest,
                (ListeningHistoryModel.song_id == latest.c.song_id)
                & (ListeningHistoryModel.played_at == latest.c.last_played),
            )
            .filter(ListeningHistoryModel.user_id == user_id)
            .group_by(ListeningHistoryModel.song_id, latest.c.last_played)
            .order_by(latest.c.last_played.desc(), ListeningHistoryModel.song_id)
            .offset(offset)
            .limit(limit)
            .all()
        )
        return int(total), [(str(e), str(s), p) for e, s, p in rows]

    def songs(self, song_ids: list[str]) -> dict[str, SongModel]:
        if not song_ids:
            return {}
        return {
            song.id: song
            for song in self.db.query(SongModel).filter(SongModel.id.in_(song_ids))
        }

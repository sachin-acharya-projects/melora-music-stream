"""Song persistence."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import func

from app.features.songs.models import SongModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class SongRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, song_id: str) -> SongModel | None:
        return self.db.query(SongModel).filter(SongModel.id == song_id).first()

    def by_ids(self, song_ids: list[str]) -> list[SongModel]:
        return self.db.query(SongModel).filter(SongModel.id.in_(song_ids)).all()

    def add(self, song: SongModel) -> None:
        self.db.add(song)

    def published_by_uploader(
        self, uploader: str, *, exclude_id: str, limit: int
    ) -> list[SongModel]:
        return (
            self.db.query(SongModel)
            .filter(
                func.lower(SongModel.uploader) == uploader.lower(),
                SongModel.id != exclude_id,
                SongModel.is_published.is_(True),
            )
            .order_by(SongModel.created_at.desc())
            .limit(limit)
            .all()
        )

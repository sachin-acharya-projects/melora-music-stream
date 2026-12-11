"""Search history persistence."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import func, select

from app.features.search.models import SearchHistoryModel

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session


class SearchHistoryRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def find_query(self, user_id: str, query: str) -> SearchHistoryModel | None:
        return (
            self.db.query(SearchHistoryModel)
            .filter(
                SearchHistoryModel.user_id == user_id,
                func.lower(SearchHistoryModel.query) == query.lower(),
            )
            .first()
        )

    def add(self, *, user_id: str, query: str, searched_at: datetime) -> None:
        self.db.add(
            SearchHistoryModel(user_id=user_id, query=query, searched_at=searched_at)
        )

    def recent(self, user_id: str, limit: int) -> list[SearchHistoryModel]:
        return (
            self.db.query(SearchHistoryModel)
            .filter(SearchHistoryModel.user_id == user_id)
            .order_by(SearchHistoryModel.searched_at.desc())
            .limit(limit)
            .all()
        )

    def get(self, user_id: str, entry_id: str) -> SearchHistoryModel | None:
        return (
            self.db.query(SearchHistoryModel)
            .filter(
                SearchHistoryModel.user_id == user_id,
                SearchHistoryModel.id == entry_id,
            )
            .first()
        )

    def delete(self, entry: SearchHistoryModel) -> None:
        self.db.delete(entry)

    def clear(self, user_id: str) -> int:
        return int(
            self.db.query(SearchHistoryModel)
            .filter(SearchHistoryModel.user_id == user_id)
            .delete()
        )

    def prune(self, user_id: str, keep: int) -> None:
        newest = (
            self.db.query(SearchHistoryModel.id)
            .filter(SearchHistoryModel.user_id == user_id)
            .order_by(SearchHistoryModel.searched_at.desc())
            .limit(keep)
            .subquery()
        )
        self.db.query(SearchHistoryModel).filter(
            SearchHistoryModel.user_id == user_id,
            SearchHistoryModel.id.notin_(select(newest)),
        ).delete(synchronize_session=False)

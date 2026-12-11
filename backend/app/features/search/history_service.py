"""Per-user search history for the recent-searches UI."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.exceptions import NotFoundError
from app.db.base import utcnow
from app.features.search.repository import SearchHistoryRepository
from app.features.search.schemas import SearchHistoryEntry

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class SearchHistoryEntryNotFoundError(NotFoundError):
    default_detail = "History entry not found"


class SearchHistoryService:
    """Record and serve a user's recent, de-duplicated search queries."""

    MAX_ENTRIES_PER_USER = 20
    MIN_QUERY_LENGTH = 2
    MAX_QUERY_LENGTH = 200

    def __init__(
        self, db: Session, *, repository: SearchHistoryRepository | None = None
    ) -> None:
        self.db = db
        self.history = repository or SearchHistoryRepository(db)

    def record(self, *, user_id: str, query: str) -> None:
        """Record a search, bumping an existing entry instead of duplicating."""
        normalized = query.strip()[: self.MAX_QUERY_LENGTH]
        if len(normalized) < self.MIN_QUERY_LENGTH:
            return
        existing = self.history.find_query(user_id, normalized)
        if existing is not None:
            existing.query = normalized
            existing.searched_at = utcnow()
        else:
            self.history.add(user_id=user_id, query=normalized, searched_at=utcnow())
        self.db.commit()
        self.history.prune(user_id, self.MAX_ENTRIES_PER_USER)
        self.db.commit()

    def list_recent(self, *, user_id: str, limit: int = 10) -> list[SearchHistoryEntry]:
        return [
            SearchHistoryEntry(
                id=row.id, query=row.query, searched_at=row.searched_at.isoformat()
            )
            for row in self.history.recent(user_id, limit)
        ]

    def delete_entry(self, *, user_id: str, entry_id: str) -> None:
        row = self.history.get(user_id, entry_id)
        if row is None:
            raise SearchHistoryEntryNotFoundError
        self.history.delete(row)
        self.db.commit()

    def clear(self, *, user_id: str) -> int:
        deleted = self.history.clear(user_id)
        self.db.commit()
        return deleted

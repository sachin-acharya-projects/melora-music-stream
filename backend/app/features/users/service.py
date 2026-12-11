from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.config import resolve_avatar_url
from app.features.users.repository import UserRepository
from app.features.users.schemas import UserSearchResult

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.auth.schemas import UserUpdate
    from app.features.users.models import UserModel


class UserService:
    """User profile updates and lookups."""

    def __init__(
        self, db: Session, *, repository: UserRepository | None = None
    ) -> None:
        self.db = db
        self.users = repository or UserRepository(db)

    def update_profile(self, *, user: UserModel, data: UserUpdate) -> UserModel:
        """Apply a partial profile update and persist it."""
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(user, key, value)
        self.db.commit()
        self.db.refresh(user)
        return user

    def search(self, *, query: str, limit: int) -> list[UserSearchResult]:
        """Search active users by username or display name (playlist invites)."""
        return [
            UserSearchResult(
                id=user.id,
                username=user.username,
                display_name=user.display_name,
                avatar_url=resolve_avatar_url(user.avatar_url),
            )
            for user in self.users.search_active(query, limit)
        ]

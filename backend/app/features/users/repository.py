"""User persistence."""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import func, or_
from sqlalchemy.orm import lazyload

from app.core.text import LIKE_ESCAPE, contains_pattern
from app.features.users.models import UserModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: str) -> UserModel | None:
        """The user row only: relationships are not eagerly loaded."""
        return (
            self.db.query(UserModel)
            .options(lazyload("*"))
            .filter(UserModel.id == user_id)
            .first()
        )

    def get_by_email(self, email: str) -> UserModel | None:
        return self.db.query(UserModel).filter(UserModel.email == email).first()

    def get_by_email_ci(self, email: str) -> UserModel | None:
        return (
            self.db.query(UserModel)
            .filter(func.lower(UserModel.email) == email.lower())
            .first()
        )

    def get_by_oauth(self, provider: str, oauth_id: str) -> UserModel | None:
        return (
            self.db.query(UserModel)
            .filter(
                UserModel.oauth_provider == provider, UserModel.oauth_id == oauth_id
            )
            .first()
        )

    def username_taken(self, username: str) -> bool:
        return (
            self.db.query(UserModel.id).filter(UserModel.username == username).first()
            is not None
        )

    def add(self, user: UserModel) -> None:
        self.db.add(user)

    def search_active(self, query: str, limit: int) -> list[UserModel]:
        pattern = contains_pattern(query)
        return (
            self.db.query(UserModel)
            .filter(
                UserModel.is_active.is_(True),
                or_(
                    UserModel.username.ilike(pattern, escape=LIKE_ESCAPE),
                    UserModel.display_name.ilike(pattern, escape=LIKE_ESCAPE),
                ),
            )
            .order_by(UserModel.username)
            .limit(limit)
            .all()
        )

    def active_page(self, *, after_id: str, limit: int) -> list[UserModel]:
        """Active users keyset-paginated by id (for background jobs)."""
        return (
            self.db.query(UserModel)
            .filter(UserModel.is_active.is_(True), UserModel.id > after_id)
            .order_by(UserModel.id)
            .limit(limit)
            .all()
        )

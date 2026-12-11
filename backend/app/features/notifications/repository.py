"""Notification persistence: the only place notification queries run."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.features.notifications.models import NotificationModel

if TYPE_CHECKING:
    from datetime import datetime

    from sqlalchemy.orm import Session


class NotificationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, notification: NotificationModel) -> None:
        self.db.add(notification)

    def list_for_user(
        self, user_id: str, *, limit: int, offset: int
    ) -> list[NotificationModel]:
        return (
            self.db.query(NotificationModel)
            .filter(NotificationModel.user_id == user_id)
            .order_by(NotificationModel.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )

    def count_for_user(self, user_id: str) -> int:
        return (
            self.db.query(NotificationModel)
            .filter(NotificationModel.user_id == user_id)
            .count()
        )

    def unread_count(self, user_id: str) -> int:
        return (
            self.db.query(NotificationModel)
            .filter(
                NotificationModel.user_id == user_id,
                NotificationModel.is_read.is_(False),
            )
            .count()
        )

    def get_for_user(
        self, user_id: str, notification_id: str
    ) -> NotificationModel | None:
        return (
            self.db.query(NotificationModel)
            .filter(
                NotificationModel.id == notification_id,
                NotificationModel.user_id == user_id,
            )
            .first()
        )

    def mark_all_read(self, user_id: str, *, read_at: datetime) -> int:
        return (
            self.db.query(NotificationModel)
            .filter(
                NotificationModel.user_id == user_id,
                NotificationModel.is_read.is_(False),
            )
            .update(
                {NotificationModel.is_read: True, NotificationModel.read_at: read_at}
            )
        )

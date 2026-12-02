"""Notification service: settings, dispatch, and inbox management."""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from app.features.notifications.providers import (
    NotificationPayload,
    NotificationProvider,
    get_active_providers,
)
from app.features.notifications.repository import NotificationRepository
from app.features.notifications.schemas import (
    NotificationInbox,
    NotificationOut,
    NotificationSettings,
)

if TYPE_CHECKING:
    from collections.abc import Callable

    from sqlalchemy.orm import Session

    from app.features.notifications.models import NotificationModel
    from app.features.users.models import UserModel

logger = logging.getLogger(__name__)

DEFAULT_EVENT_SETTINGS: NotificationSettings = {
    "new_release": {
        "in_app": True,
        "email": False,
        "push": False,
    },
    "bug_report": {
        "in_app": True,
        "email": True,
        "push": False,
    },
}

CHANNEL_KEYS = ("in_app", "email", "push")


def default_notification_settings() -> NotificationSettings:
    """Deep-copy the default per-event channel settings."""
    return {event: dict(channels) for event, channels in DEFAULT_EVENT_SETTINGS.items()}


def _merge_settings(target: NotificationSettings, updates: dict[str, Any]) -> None:
    """Apply boolean channel toggles from ``updates``; ignore anything else."""
    for event, channels in updates.items():
        if not isinstance(channels, dict):
            continue
        target.setdefault(event, {})
        for key in CHANNEL_KEYS:
            if isinstance(channels.get(key), bool):
                target[event][key] = channels[key]


def _utcnow() -> datetime:
    return datetime.now(UTC)


class NotificationService:
    """Create and query a user's notifications."""

    def __init__(
        self,
        db: Session,
        *,
        repository: NotificationRepository | None = None,
        providers: Callable[[], list[NotificationProvider]] = get_active_providers,
    ) -> None:
        self.db = db
        self.notifications = repository or NotificationRepository(db)
        self.providers = providers

    # -- settings -----------------------------------------------------------
    def get_settings(self, user: UserModel) -> NotificationSettings:
        """The user's per-event channel toggles, merged with defaults."""
        merged = default_notification_settings()
        _merge_settings(merged, user.notification_settings or {})
        return merged

    def update_settings(
        self, *, user: UserModel, settings: dict[str, Any]
    ) -> NotificationSettings:
        """Apply a partial update of the user's notification settings."""
        current = self.get_settings(user)
        _merge_settings(current, settings)
        user.notification_settings = current
        self.db.commit()
        self.db.refresh(user)
        return self.get_settings(user)

    # -- dispatch -----------------------------------------------------------
    def dispatch(
        self,
        *,
        user: UserModel,
        event_type: str,
        title: str,
        message: str | None = None,
        data: dict[str, Any] | None = None,
    ) -> None:
        """Send a notification to every channel the user has enabled.

        The in-app channel is delivered by persisting a row; email/FCM are only
        attempted when both the config flag and the user's per-channel toggle
        allow them. Failures are contained per provider.
        """
        user_settings = self.get_settings(user).get(event_type, {})
        payload = NotificationPayload(
            event_type=event_type,
            user_id=user.id,
            title=title,
            message=message,
            data=data,
        )
        for provider in self.providers():
            channel_key = "push" if provider.channel == "fcm" else provider.channel
            if not user_settings.get(channel_key, False):
                continue
            try:
                provider.send(self.db, payload)
                self.db.commit()
            # boundary: providers wrap arbitrary transports (DB, SMTP, FCM); one
            # failing channel must never break the others or the caller.
            except Exception:
                self.db.rollback()
                logger.warning(
                    "Notification %s/%s failed for user %s",
                    provider.channel,
                    event_type,
                    user.id,
                    exc_info=True,
                )

    # -- inbox --------------------------------------------------------------
    def list_for_user(
        self, *, user_id: str, limit: int = 20, offset: int = 0
    ) -> list[NotificationModel]:
        """The user's in-app notifications, newest first."""
        return self.notifications.list_for_user(user_id, limit=limit, offset=offset)

    def inbox(self, *, user_id: str, limit: int, offset: int) -> NotificationInbox:
        return NotificationInbox(
            total=self.notifications.count_for_user(user_id),
            unread_count=self.unread_count(user_id=user_id),
            items=[
                NotificationOut(
                    id=n.id,
                    channel=n.channel,
                    type=n.type,
                    title=n.title,
                    message=n.message,
                    data=n.data,
                    is_read=n.is_read,
                    created_at=n.created_at.isoformat() if n.created_at else None,
                )
                for n in self.list_for_user(user_id=user_id, limit=limit, offset=offset)
            ],
        )

    def unread_count(self, *, user_id: str) -> int:
        return self.notifications.unread_count(user_id)

    def mark_read(
        self, *, user_id: str, notification_id: str
    ) -> NotificationModel | None:
        """Mark one notification read (scoped to the user); None if not theirs."""
        notification = self.notifications.get_for_user(user_id, notification_id)
        if notification is None:
            return None
        notification.is_read = True
        notification.read_at = notification.read_at or _utcnow()
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def mark_all_read(self, *, user_id: str) -> int:
        """Mark every unread notification read; returns the count updated."""
        updated = self.notifications.mark_all_read(user_id, read_at=_utcnow())
        self.db.commit()
        return updated

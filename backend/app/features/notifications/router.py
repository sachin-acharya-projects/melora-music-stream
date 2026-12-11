"""In-app notification inbox and per-event channel settings."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, SessionDep
from app.features.notifications.schemas import (
    MarkAllReadResult,
    MarkReadResult,
    NotificationInbox,
    NotificationSettings,
    UnreadCount,
)
from app.features.notifications.service import NotificationService

router = APIRouter()


def get_notification_service(db: SessionDep) -> NotificationService:
    return NotificationService(db)


NotificationServiceDep = Annotated[
    NotificationService, Depends(get_notification_service)
]


@router.get("/")
def list_notifications(
    service: NotificationServiceDep,
    current_user: CurrentUser,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> NotificationInbox:
    """Return the user's in-app notifications, newest first."""
    return service.inbox(user_id=current_user.id, limit=limit, offset=offset)


@router.get("/unread-count")
def get_unread_count(
    service: NotificationServiceDep, current_user: CurrentUser
) -> UnreadCount:
    """Return how many in-app notifications are unread."""
    return UnreadCount(unread_count=service.unread_count(user_id=current_user.id))


@router.post("/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    service: NotificationServiceDep,
    current_user: CurrentUser,
) -> MarkReadResult:
    notification = service.mark_read(
        user_id=current_user.id, notification_id=notification_id
    )
    return MarkReadResult(ok=notification is not None)


@router.post("/read-all")
def mark_all_notifications_read(
    service: NotificationServiceDep, current_user: CurrentUser
) -> MarkAllReadResult:
    return MarkAllReadResult(updated=service.mark_all_read(user_id=current_user.id))


@router.get("/settings")
def get_notification_settings(
    service: NotificationServiceDep, current_user: CurrentUser
) -> NotificationSettings:
    """Return the user's per-event notification channel toggles."""
    return service.get_settings(current_user)


@router.patch("/settings")
def update_notification_settings(
    payload: dict[str, Any],
    service: NotificationServiceDep,
    current_user: CurrentUser,
) -> NotificationSettings:
    """Partially update the user's per-event notification channel toggles."""
    return service.update_settings(user=current_user, settings=payload)

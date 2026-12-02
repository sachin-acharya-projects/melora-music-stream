from typing import Annotated, Any

from fastapi import APIRouter, Depends

from app.api.deps import CurrentUser, SessionDep
from app.core.pagination import CursorPaginationParams
from app.schemas.responses import NotificationCursorPage
from app.services.notifications import notification_service

router = APIRouter()


@router.get("/")
def list_notifications(
    db: SessionDep,
    current_user: CurrentUser,
    pagination: Annotated[CursorPaginationParams, Depends()],
) -> NotificationCursorPage:
    """Return the user's in-app notifications, newest first (cursor-based)."""
    return notification_service.list_for_user_cursor(
        db, user_id=current_user.id, cursor=pagination.cursor, params=pagination
    )


@router.get("/unread-count")
def get_unread_count(db: SessionDep, current_user: CurrentUser) -> dict[str, int]:
    """Return how many in-app notifications are unread."""
    return {
        "unread_count": notification_service.unread_count(db, user_id=current_user.id)
    }


@router.post("/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    db: SessionDep,
    current_user: CurrentUser,
) -> dict[str, Any]:
    notification = notification_service.mark_read(
        db, user_id=current_user.id, notification_id=notification_id
    )
    if notification is None:
        return {"ok": False}
    return {"ok": True}


@router.post("/read-all")
def mark_all_notifications_read(
    db: SessionDep,
    current_user: CurrentUser,
) -> dict[str, Any]:
    count = notification_service.mark_all_read(db, user_id=current_user.id)
    return {"updated": count}


@router.get("/settings")
def get_notification_settings(
    current_user: CurrentUser,
) -> dict[str, Any]:
    """Return the user's per-event notification channel toggles."""
    return notification_service.get_settings(current_user)


@router.patch("/settings")
def update_notification_settings(
    payload: dict[str, Any],
    db: SessionDep,
    current_user: CurrentUser,
) -> dict[str, Any]:
    """Partially update the user's per-event notification channel toggles."""
    return notification_service.update_settings(db, user=current_user, settings=payload)

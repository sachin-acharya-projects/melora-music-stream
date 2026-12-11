from typing import Any

from pydantic import BaseModel

# ``{event_type: {"in_app" | "email" | "push": enabled}}``
NotificationSettings = dict[str, dict[str, bool]]


class NotificationOut(BaseModel):
    id: str
    channel: str
    type: str
    title: str
    message: str | None = None
    data: dict[str, Any] | None = None
    is_read: bool
    created_at: str | None = None


class NotificationInbox(BaseModel):
    total: int
    unread_count: int
    items: list[NotificationOut]


class UnreadCount(BaseModel):
    unread_count: int


class MarkReadResult(BaseModel):
    ok: bool


class MarkAllReadResult(BaseModel):
    updated: int

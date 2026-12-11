from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.core.config import resolve_avatar_url


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"  # noqa: S105


class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    display_name: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    role: str
    is_active: bool
    is_super_admin: bool = False
    oauth_provider: str | None = None
    favorite_genres: list[str] = []
    privacy_settings: dict[str, Any] = {}
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @model_validator(mode="after")
    def _resolve_avatar(self) -> "UserResponse":
        self.avatar_url = resolve_avatar_url(self.avatar_url)
        return self


class UserUpdate(BaseModel):
    display_name: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    favorite_genres: list[str] | None = None
    privacy_settings: dict[str, Any] | None = None


class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    display_name: str | None = None


class RefreshRequest(BaseModel):
    """Body of ``POST /auth/refresh`` (same field the web client sends)."""

    refresh_token: str | None = None


class CodeExchangeRequest(BaseModel):
    """Body of ``POST /auth/exchange``: the one-time code from the callback."""

    code: str = Field(min_length=1, max_length=200)


class MessageResponse(BaseModel):
    message: str

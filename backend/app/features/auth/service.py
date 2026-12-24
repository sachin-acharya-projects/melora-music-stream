"""Authentication: JWT sessions, token revocation and Google sign-in."""

from __future__ import annotations

import logging
import secrets
from pathlib import Path
from typing import TYPE_CHECKING, Any

from app.core import security
from app.core.config import settings
from app.core.exceptions import (
    BadRequestError,
    ForbiddenError,
    ServerConfigurationError,
    UnauthorizedError,
)
from app.core.messages import Messages
from app.features.users.models import UserModel, UserRole
from app.features.users.repository import UserRepository
from app.integrations import google
from app.integrations.cache import one_time

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

LOGIN_CODE_PREFIX = "auth:login-code:"


class AccountDeactivatedError(ForbiddenError):
    default_detail = Messages.ACCOUNT_DEACTIVATED


class AuthService:
    """Authentication and authorization service."""

    def __init__(
        self, db: Session, *, repository: UserRepository | None = None
    ) -> None:
        self.db = db
        self.users = repository or UserRepository(db)

    # -- tokens -------------------------------------------------------------
    @staticmethod
    def create_tokens_for_user(user: UserModel) -> dict[str, str]:
        """Access + refresh tokens carrying the user's current token version."""
        data = {"sub": user.id, "email": user.email, "ver": user.token_version or 0}
        return {
            "access_token": security.create_access_token(data),
            "refresh_token": security.create_refresh_token(data),
        }

    def _user_for_payload(self, payload: dict[str, Any]) -> UserModel:
        user_id = payload.get("sub")
        if not user_id:
            raise UnauthorizedError(Messages.INVALID_TOKEN_PAYLOAD)
        user = self.users.get(str(user_id))
        if user is None:
            raise UnauthorizedError(Messages.USER_NOT_FOUND_OR_INACTIVE)
        if not user.is_active:
            raise AccountDeactivatedError
        # Tokens minted before the last logout carry an older version.
        if int(payload.get("ver", 0)) != (user.token_version or 0):
            raise UnauthorizedError(Messages.TOKEN_REVOKED)
        return user

    def user_from_access_token(self, token: str | None) -> UserModel:
        """The active user for a valid, unrevoked access token."""
        if not token:
            raise UnauthorizedError(Messages.NOT_AUTHENTICATED)
        payload = security.decode_token(token)
        if not payload or payload.get("type") != security.ACCESS:
            raise UnauthorizedError(Messages.INVALID_OR_EXPIRED_TOKEN)
        return self._user_for_payload(payload)

    def optional_user_from_access_token(self, token: str | None) -> UserModel | None:
        if not token:
            return None
        try:
            return self.user_from_access_token(token)
        except (UnauthorizedError, ForbiddenError):
            return None

    def refresh(self, refresh_token: str | None) -> dict[str, str]:
        """New token pair for a valid, unrevoked refresh token."""
        if not refresh_token:
            raise BadRequestError(Messages.REFRESH_TOKEN_REQUIRED)
        payload = security.decode_token(refresh_token)
        if not payload or payload.get("type") != security.REFRESH:
            raise UnauthorizedError(Messages.INVALID_REFRESH_TOKEN)
        return self.create_tokens_for_user(self._user_for_payload(payload))

    def logout(self, user: UserModel) -> None:
        """Revoke every access/refresh token issued to ``user`` so far."""
        user.token_version = (user.token_version or 0) + 1
        self.db.commit()

    # -- one-time login codes -------------------------------------------------
    def issue_login_code(self, user: UserModel) -> str:
        """Opaque, single-use code the web client exchanges for tokens."""
        code = secrets.token_urlsafe(32)
        one_time.put(
            LOGIN_CODE_PREFIX + code,
            {"user_id": user.id},
            settings.OAUTH_CODE_TTL_SECONDS,
        )
        return code

    def exchange_login_code(self, code: str) -> dict[str, str]:
        entry = one_time.take(LOGIN_CODE_PREFIX + code) if code else None
        if not isinstance(entry, dict) or not entry.get("user_id"):
            raise UnauthorizedError(Messages.INVALID_LOGIN_CODE)
        user = self.users.get(str(entry["user_id"]))
        if user is None:
            raise UnauthorizedError(Messages.USER_NOT_FOUND_OR_INACTIVE)
        if not user.is_active:
            raise AccountDeactivatedError
        return self.create_tokens_for_user(user)

    # -- authorization --------------------------------------------------------
    @staticmethod
    def require_role(user: UserModel, *roles: UserRole) -> None:
        if user.role not in [r.value for r in roles]:
            raise ForbiddenError(Messages.INSUFFICIENT_PERMISSIONS)

    @staticmethod
    def is_super_admin(user: UserModel) -> bool:
        """True if the user is the operator-defined root admin (``ROOT_ADMIN_EMAIL``).

        The super admin is the only account allowed to change other admin
        accounts (role changes and deactivation).
        """
        root = settings.ROOT_ADMIN_EMAIL.strip().lower()
        return (
            bool(root)
            and user.role == UserRole.ADMIN.value
            and user.email.strip().lower() == root
        )

    # -- Google sign-in -------------------------------------------------------
    @staticmethod
    def require_oauth_configured() -> None:
        if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
            raise ServerConfigurationError(Messages.GOOGLE_OAUTH_NOT_CONFIGURED)

    @staticmethod
    def validate_google_oauth_info(user_info: dict[str, Any] | None) -> dict[str, str]:
        """Required fields from Google's userinfo payload."""
        if not user_info:
            raise BadRequestError(Messages.NO_USER_INFO_FROM_GOOGLE)
        google_id = user_info.get("sub")
        email = user_info.get("email")
        if not google_id or not email:
            raise BadRequestError(Messages.MISSING_REQUIRED_GOOGLE_USER_INFO)
        return {
            "google_id": str(google_id),
            "email": str(email),
            "name": str(user_info.get("name", "")),
            "avatar_url": str(user_info.get("picture", "")),
        }

    @staticmethod
    def save_avatar(google_id: str, avatar_url: str) -> str | None:
        """Download a Google avatar into the media dir; returns its URL path."""
        if not avatar_url:
            return None
        ext = Path(avatar_url.split("?", maxsplit=1)[0]).suffix or ".jpg"
        filename = f"google_{google_id}{ext}"
        local_path = settings.avatars_dir_path / filename
        if local_path.exists():
            return f"{settings.avatars_url_prefix}/{filename}"
        content = google.download_avatar(avatar_url)
        if content is None:
            return None
        try:
            settings.avatars_dir_path.mkdir(parents=True, exist_ok=True)
            local_path.write_bytes(content)
        except OSError:
            logger.warning("Could not store avatar %s", local_path, exc_info=True)
            return None
        return f"{settings.avatars_url_prefix}/{filename}"

    def upsert_google_user(
        self,
        *,
        google_id: str,
        email: str,
        name: str | None = None,
        avatar_url: str | None = None,
    ) -> UserModel:
        """Get or create a user from Google OAuth data."""
        user = self.users.get_by_oauth("google", google_id)
        if user is None:
            user = self.users.get_by_email(email)
            if user is not None:
                user.oauth_provider = "google"
                user.oauth_id = google_id
        if user is not None:
            if not user.is_active:
                raise AccountDeactivatedError
            if name and user.display_name != name:
                user.display_name = name
            if avatar_url and user.avatar_url != avatar_url:
                user.avatar_url = avatar_url
            self.db.commit()
            self.db.refresh(user)
            return user

        user = UserModel(
            email=email,
            username=self._unique_username(email, name),
            display_name=name,
            avatar_url=avatar_url,
            oauth_provider="google",
            oauth_id=google_id,
            # The operator's account (ROOT_ADMIN_EMAIL) is an admin from its first sign-in.
            # Accounts that already exist are promoted at startup (bootstrap_root_admin).
            role=UserRole.ADMIN if self._is_root_admin_email(email) else UserRole.USER,
            is_active=True,
        )
        self.users.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    @staticmethod
    def _is_root_admin_email(email: str) -> bool:
        root = settings.ROOT_ADMIN_EMAIL.strip().lower()
        return bool(root) and email.strip().lower() == root

    def _unique_username(self, email: str, name: str | None) -> str:
        base = name.lower().replace(" ", "_") if name else email.split("@", 1)[0]
        username, counter = base, 1
        while self.users.username_taken(username):
            username = f"{base}_{counter}"
            counter += 1
        return username

    def authenticate_password(self, email: str, password: str) -> UserModel:
        user = self.users.get_by_email(email)
        if (
            user is None
            or not user.password_hash
            or not security.verify_password(password, user.password_hash)
        ):
            raise UnauthorizedError(Messages.INVALID_CREDENTIALS)
        return user

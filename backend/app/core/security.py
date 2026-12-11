"""Password hashing and JWT encoding/decoding."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any, cast

import bcrypt
from jose import JWTError, jwt

from app.core.config import settings

ACCESS = "access"
REFRESH = "refresh"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode(), hashed_password.encode())


def _encode(data: dict[str, Any], *, token_type: str, expires_in: timedelta) -> str:
    payload = {**data, "exp": datetime.now(UTC) + expires_in, "type": token_type}
    return cast(
        "str",
        jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM),
    )


def create_access_token(
    data: dict[str, Any], expires_delta: timedelta | None = None
) -> str:
    return _encode(
        data,
        token_type=ACCESS,
        expires_in=expires_delta
        or timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES),
    )


def create_refresh_token(data: dict[str, Any]) -> str:
    return _encode(
        data,
        token_type=REFRESH,
        expires_in=timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
    )


def decode_token(token: str) -> dict[str, Any] | None:
    """Decoded, signature- and expiry-checked payload, or None."""
    try:
        return cast(
            "dict[str, Any]",
            jwt.decode(
                token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM]
            ),
        )
    except JWTError:
        return None

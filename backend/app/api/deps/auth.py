from collections.abc import Callable
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.api.deps.database import SessionDep
from app.features.auth.service import AuthService
from app.features.users.models import UserModel, UserRole

security = HTTPBearer(auto_error=False)

Credentials = Annotated[HTTPAuthorizationCredentials | None, Depends(security)]


def get_current_user(credentials: Credentials, db: SessionDep) -> UserModel:
    """The authenticated user (row only, no relationships eagerly loaded)."""
    token = credentials.credentials if credentials else None
    return AuthService(db).user_from_access_token(token)


def get_current_user_optional(
    credentials: Credentials, db: SessionDep
) -> UserModel | None:
    """The authenticated user, or None when no valid token was sent."""
    token = credentials.credentials if credentials else None
    return AuthService(db).optional_user_from_access_token(token)


CurrentUser = Annotated[UserModel, Depends(get_current_user)]
OptionalUser = Annotated[UserModel | None, Depends(get_current_user_optional)]


def require_role(*roles: UserRole) -> Callable[..., UserModel]:
    """Dependency factory that requires the user to have one of ``roles``."""

    def role_checker(user: CurrentUser) -> UserModel:
        AuthService.require_role(user, *roles)
        return user

    return role_checker


require_admin = require_role(UserRole.ADMIN)
require_user = require_role(UserRole.ADMIN, UserRole.USER)

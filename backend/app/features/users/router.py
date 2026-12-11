from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, SessionDep
from app.core.config import settings
from app.features.users.schemas import UserSearchResult
from app.features.users.service import UserService

router = APIRouter()


def get_user_service(db: SessionDep) -> UserService:
    return UserService(db)


UserServiceDep = Annotated[UserService, Depends(get_user_service)]


@router.get("/search")
def search_users(
    service: UserServiceDep,
    _user: CurrentUser,
    q: Annotated[str, Query(min_length=1, max_length=50)],
    limit: Annotated[int, Query(ge=1, le=settings.USER_SEARCH_LIMIT_MAX)] = (
        settings.USER_SEARCH_LIMIT_DEFAULT
    ),
) -> list[UserSearchResult]:
    """Search users by username or display name (for playlist invites)."""
    return service.search(query=q, limit=limit)

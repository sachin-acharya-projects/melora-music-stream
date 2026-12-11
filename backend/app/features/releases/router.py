from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, SessionDep
from app.core.config import settings
from app.features.releases.schemas import ReleasePage
from app.features.releases.service import ReleaseService

router = APIRouter()


def get_release_service(db: SessionDep) -> ReleaseService:
    return ReleaseService(db)


ReleaseServiceDep = Annotated[ReleaseService, Depends(get_release_service)]


@router.get("/")
def get_releases(
    service: ReleaseServiceDep,
    current_user: CurrentUser,
    limit: Annotated[int, Query(ge=1, le=settings.RELEASES_PAGE_SIZE_MAX)] = (
        settings.RELEASES_PAGE_SIZE_DEFAULT
    ),
    offset: Annotated[int, Query(ge=0)] = 0,
    artist_id: Annotated[str | None, Query(max_length=100)] = None,
) -> ReleasePage:
    """New releases from artists the user follows, newest first."""
    return service.get_followed_releases(
        user=current_user, limit=limit, offset=offset, artist_id=artist_id
    )

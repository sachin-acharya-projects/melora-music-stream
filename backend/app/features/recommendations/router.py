from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, SessionDep
from app.features.recommendations.service import (
    RECOMMENDATIONS_DEFAULT_LIMIT,
    RECOMMENDATIONS_MAX_LIMIT,
    RecommendationsService,
)
from app.features.songs.schemas import SongOut

router = APIRouter()


def get_recommendations_service(db: SessionDep) -> RecommendationsService:
    return RecommendationsService(db)


RecommendationsServiceDep = Annotated[
    RecommendationsService, Depends(get_recommendations_service)
]


@router.get("/")
def get_recommendations(
    service: RecommendationsServiceDep,
    current_user: CurrentUser,
    limit: Annotated[int, Query(ge=1, le=RECOMMENDATIONS_MAX_LIMIT)] = (
        RECOMMENDATIONS_DEFAULT_LIMIT
    ),
) -> list[SongOut]:
    """Suggest songs based on listening history and followed artists."""
    return service.get_for_user(user_id=current_user.id, limit=limit)

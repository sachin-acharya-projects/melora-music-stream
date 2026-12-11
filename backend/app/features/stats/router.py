from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, SessionDep
from app.features.stats.schemas import NamedPlays, TopSong, UserStats
from app.features.stats.service import StatsService

router = APIRouter()

Limit = Annotated[int, Query(ge=1, le=100)]
Offset = Annotated[int, Query(ge=0, le=1000)]


def get_stats_service(db: SessionDep) -> StatsService:
    return StatsService(db)


StatsServiceDep = Annotated[StatsService, Depends(get_stats_service)]


@router.get("/")
def get_stats(service: StatsServiceDep, current_user: CurrentUser) -> UserStats:
    return service.get_stats(user_id=current_user.id)


@router.get("/top-artists")
def get_top_artists(
    service: StatsServiceDep,
    current_user: CurrentUser,
    limit: Limit = 10,
    offset: Offset = 0,
) -> list[NamedPlays]:
    return service.get_top_artists(user_id=current_user.id, limit=limit, offset=offset)


@router.get("/top-songs")
def get_top_songs(
    service: StatsServiceDep,
    current_user: CurrentUser,
    limit: Limit = 10,
    offset: Offset = 0,
) -> list[TopSong]:
    return service.get_top_songs(user_id=current_user.id, limit=limit, offset=offset)


@router.get("/genres")
def get_genres(
    service: StatsServiceDep,
    current_user: CurrentUser,
    limit: Limit = 10,
    offset: Offset = 0,
) -> list[NamedPlays]:
    return service.get_genres(user_id=current_user.id, limit=limit, offset=offset)


@router.post("/recalculate")
def recalculate_stats(service: StatsServiceDep, current_user: CurrentUser) -> UserStats:
    return service.recalculate(user_id=current_user.id)

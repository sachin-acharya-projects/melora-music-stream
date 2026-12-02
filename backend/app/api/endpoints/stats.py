from typing import Annotated, Any, cast

from fastapi import APIRouter, Depends
from fastapi_pagination import Page

from app.api.deps import CurrentUser, SessionDep
from app.core.pagination import PaginationParams
from app.schemas.responses import GenreStatResponse, TopArtistResponse, TopSongResponse
from app.services.stats import StatsService

router = APIRouter()


@router.get("/")
def get_stats(db: SessionDep, current_user: CurrentUser) -> dict[str, Any]:
    return StatsService.get_stats(db, user_id=current_user.id)


@router.get("/top-artists")
def get_top_artists(
    db: SessionDep,
    current_user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
) -> Page[TopArtistResponse]:
    page = StatsService.get_top_artists(db, user_id=current_user.id, params=pagination)
    return cast("Page[TopArtistResponse]", page)


@router.get("/top-songs")
def get_top_songs(
    db: SessionDep,
    current_user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
) -> Page[TopSongResponse]:
    page = StatsService.get_top_songs(db, user_id=current_user.id, params=pagination)
    return cast("Page[TopSongResponse]", page)


@router.get("/genres")
def get_genres(
    db: SessionDep,
    current_user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
) -> Page[GenreStatResponse]:
    page = StatsService.get_genres(db, user_id=current_user.id, params=pagination)
    return cast("Page[GenreStatResponse]", page)


@router.post("/recalculate")
def recalculate_stats(db: SessionDep, current_user: CurrentUser) -> dict[str, Any]:
    return StatsService.recalculate(db, user_id=current_user.id)

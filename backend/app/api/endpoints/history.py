from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query
from fastapi_pagination import Page
from fastapi_pagination.cursor import CursorPage

from app.api.deps import CurrentUser, SessionDep
from app.core.pagination import CursorPaginationParams, PaginationParams
from app.schemas.history import HistoryRecordCreate, HistoryUpdate
from app.services.history import HistoryService

router = APIRouter()


@router.post("/")
def record_listen(
    data: HistoryRecordCreate, db: SessionDep, current_user: CurrentUser
) -> dict[str, Any]:
    return HistoryService.record_listen(db, user_id=current_user.id, data=data)


@router.get("/")
def get_history(
    db: SessionDep,
    current_user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
) -> Page[dict[str, Any]]:
    return HistoryService.get_history(db, user_id=current_user.id, params=pagination)


@router.patch("/{entry_id}")
def update_history_entry(
    entry_id: str, data: HistoryUpdate, db: SessionDep, current_user: CurrentUser
) -> dict[str, Any]:
    return HistoryService.update_play_duration(
        db,
        entry_id=entry_id,
        user_id=current_user.id,
        play_duration=data.play_duration,
    )


@router.get("/recent")
def get_recent_history(
    db: SessionDep,
    current_user: CurrentUser,
    limit: Annotated[int, Query(ge=1, le=500)] = 50,
) -> list[dict[str, Any]]:
    return HistoryService.get_recent(db, user_id=current_user.id, limit=limit)


@router.get("/recently-played")
def get_recently_played(
    db: SessionDep,
    current_user: CurrentUser,
    pagination: Annotated[CursorPaginationParams, Depends()],
) -> CursorPage[dict[str, Any]]:
    return HistoryService.get_recently_played_cursor(
        db, user_id=current_user.id, cursor=pagination.cursor, params=pagination
    )


@router.get("/stats")
def get_history_stats(db: SessionDep, current_user: CurrentUser) -> dict[str, Any]:
    return HistoryService.get_stats(db, user_id=current_user.id)

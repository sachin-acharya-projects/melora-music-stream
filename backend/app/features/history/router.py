from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import CurrentUser, SessionDep
from app.features.history.schemas import (
    HistoryEntry,
    HistoryPage,
    HistoryRecordCreate,
    HistoryUpdate,
    RecentlyPlayedPage,
)
from app.features.history.service import HistoryService
from app.features.stats.schemas import UserStats

router = APIRouter()

Page = Annotated[int, Query(ge=1)]
PageSize = Annotated[int, Query(ge=1, le=500)]


def get_history_service(db: SessionDep) -> HistoryService:
    return HistoryService(db)


HistoryServiceDep = Annotated[HistoryService, Depends(get_history_service)]


@router.post("/")
def record_listen(
    data: HistoryRecordCreate, service: HistoryServiceDep, current_user: CurrentUser
) -> HistoryEntry:
    return service.record_listen(user_id=current_user.id, data=data)


@router.get("/")
def get_history(
    service: HistoryServiceDep,
    current_user: CurrentUser,
    page: Page = 1,
    page_size: PageSize = 50,
) -> HistoryPage:
    return service.get_history(user_id=current_user.id, page=page, page_size=page_size)


@router.patch("/{entry_id}")
def update_history_entry(
    entry_id: str,
    data: HistoryUpdate,
    service: HistoryServiceDep,
    current_user: CurrentUser,
) -> HistoryEntry:
    return service.update_play_duration(
        entry_id=entry_id, user_id=current_user.id, play_duration=data.play_duration
    )


@router.get("/recent")
def get_recent_history(
    service: HistoryServiceDep, current_user: CurrentUser, limit: PageSize = 50
) -> list[HistoryEntry]:
    return service.get_recent(user_id=current_user.id, limit=limit)


@router.get("/recently-played")
def get_recently_played(
    service: HistoryServiceDep,
    current_user: CurrentUser,
    page: Page = 1,
    page_size: PageSize = 50,
) -> RecentlyPlayedPage:
    return service.get_recently_played(
        user_id=current_user.id, page=page, page_size=page_size
    )


@router.get("/stats")
def get_history_stats(
    service: HistoryServiceDep, current_user: CurrentUser
) -> UserStats:
    return service.get_stats(user_id=current_user.id)

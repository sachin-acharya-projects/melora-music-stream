from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response

from app.api.deps import CurrentUser, OptionalUser, SessionDep
from app.features.search.history_service import SearchHistoryService
from app.features.search.schemas import (
    DeletedCount,
    OkResponse,
    SearchHistoryEntry,
    SearchResults,
)
from app.features.search.service import SearchService
from app.features.songs.schemas import SongOut

router = APIRouter()

SearchQuery = Annotated[str, Query(min_length=1, max_length=200)]


def get_history_service(db: SessionDep) -> SearchHistoryService:
    return SearchHistoryService(db)


HistoryServiceDep = Annotated[SearchHistoryService, Depends(get_history_service)]


def get_search_service(history: HistoryServiceDep) -> SearchService:
    return SearchService(history=history)


SearchServiceDep = Annotated[SearchService, Depends(get_search_service)]


@router.get("/")
def search(
    q: SearchQuery,
    response: Response,
    service: SearchServiceDep,
    current_user: OptionalUser,
) -> SearchResults:
    """Grouped search results from YTMusic, falling back to plain YouTube."""
    results = service.search(q, user_id=current_user.id if current_user else None)
    if results.cached:
        response.headers["X-Cache-Status"] = "HIT"
    return results


@router.get("/suggestions")
def suggestions(q: SearchQuery, service: SearchServiceDep) -> list[str]:
    """Query completions for the search box."""
    return service.suggestions(q)


@router.get("/tracks")
def search_tracks(
    playlist_id: SearchQuery,
    service: SearchServiceDep,
    limit: Annotated[int, Query(ge=1, le=50)] = 30,
) -> list[SongOut]:
    """Tracks for an album or playlist search result.

    ``playlist_id`` may be an audio playlist id or an album browse id; both
    are tried so every album/playlist row can be played.
    """
    return service.tracks(playlist_id, limit=limit)


@router.get("/history")
def search_history(
    service: HistoryServiceDep,
    current_user: CurrentUser,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> list[SearchHistoryEntry]:
    """Recent, de-duplicated searches for the current user."""
    return service.list_recent(user_id=current_user.id, limit=limit)


@router.delete("/history")
def clear_search_history(
    service: HistoryServiceDep, current_user: CurrentUser
) -> DeletedCount:
    """Remove every search from the current user's history."""
    return DeletedCount(deleted=service.clear(user_id=current_user.id))


@router.delete("/history/{entry_id}")
def delete_search_history_entry(
    entry_id: str, service: HistoryServiceDep, current_user: CurrentUser
) -> OkResponse:
    """Remove a single search entry."""
    service.delete_entry(user_id=current_user.id, entry_id=entry_id)
    return OkResponse()

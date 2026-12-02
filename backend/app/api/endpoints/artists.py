from typing import Annotated, Any, cast

from fastapi import APIRouter, BackgroundTasks, Depends, Query
from fastapi_pagination import Page
from fastapi_pagination.cursor import CursorPage

from app.api.deps import (
    CurrentUser,
    OptionalUser,
    SessionDep,
)
from app.core.pagination import CursorPaginationParams, PaginationParams
from app.schemas.artist import YouTubeArtistImport
from app.schemas.responses import ArtistRecentlyPlayedResponse, SongResponse
from app.services.artist import ArtistService
from app.services.youtube_artist import YouTubeArtistService

router = APIRouter()


@router.get("/")
def get_artists(
    db: SessionDep,
    user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
    search: Annotated[str | None, Query(max_length=100)] = None,
    sort_by: Annotated[
        str,
        Query(pattern="^(name|follower_count|monthly_listeners|created_at|plays)$"),
    ] = "follower_count",
    order: Annotated[str, Query(pattern="^(asc|desc)$")] = "desc",
    source: Annotated[str | None, Query(pattern="^(youtube)$")] = None,
) -> Page[dict[str, Any]]:
    return ArtistService.get_all_artists(
        db,
        user,
        search=search,
        sort_by=sort_by,
        order=order,
        source=source,
        params=pagination,
    )


@router.get("/featured")
def get_featured_artists(db: SessionDep, user: CurrentUser) -> dict[str, Any]:
    return ArtistService.get_featured_artists(db, user)


@router.get("/suggested")
def get_suggested_artists(
    db: SessionDep,
    user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
) -> Page[dict[str, Any]]:
    return ArtistService.get_suggested_artists(db, user.id, params=pagination)


@router.get("/following")
def get_following_artists(
    db: SessionDep,
    user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
    search: Annotated[str | None, Query(max_length=100)] = None,
    source: Annotated[str | None, Query(pattern="^(youtube|platform)$")] = None,
) -> Page[dict[str, Any]]:
    return ArtistService.get_following_artists(
        db, user, search=search, source=source, params=pagination
    )


@router.get("/youtube/search")
def search_youtube_artists(
    db: SessionDep,
    _: CurrentUser,
    q: Annotated[str, Query(min_length=1, max_length=100)],
    limit: Annotated[int, Query(ge=1, le=20)] = 6,
) -> dict[str, Any]:
    return YouTubeArtistService.search(db, query=q, limit=limit)


@router.post("/youtube/import")
def import_youtube_artist(
    data: YouTubeArtistImport,
    db: SessionDep,
    _: CurrentUser,
) -> dict[str, Any]:
    return YouTubeArtistService.import_artist(db, data)


@router.get("/{slug}")
def get_artist(
    db: SessionDep,
    user: OptionalUser,
    slug: str,
    background_tasks: BackgroundTasks,
) -> dict[str, Any]:
    result = ArtistService.get_artist_by_slug(db, slug, user, enrich=False)
    background_tasks.add_task(ArtistService.enrich_artist_in_background, result["id"])
    return result


@router.get("/{slug}/recently-played")
def get_artist_recently_played(
    db: SessionDep,
    user: CurrentUser,
    slug: str,
    pagination: Annotated[CursorPaginationParams, Depends()],
) -> CursorPage[ArtistRecentlyPlayedResponse]:
    page = ArtistService.get_recently_played(
        db, slug, user.id, cursor=pagination.cursor, params=pagination
    )
    return cast("CursorPage[ArtistRecentlyPlayedResponse]", page)


@router.get("/{slug}/songs")
def get_artist_songs(
    db: SessionDep,
    slug: str,
    pagination: Annotated[PaginationParams, Depends()],
) -> Page[SongResponse]:
    page = ArtistService.get_artist_songs(db, slug, params=pagination)
    return cast("Page[SongResponse]", page)


@router.get("/{slug}/albums")
def get_artist_albums(
    db: SessionDep,
    slug: str,
    pagination: Annotated[PaginationParams, Depends()],
    songs_limit: Annotated[int, Query(ge=0, le=20)] = 5,
) -> dict[str, Any]:
    return ArtistService.get_artist_albums(
        db, slug, songs_limit=songs_limit, params=pagination
    )


@router.post("/{artist_id}/follow")
def toggle_follow(artist_id: str, db: SessionDep, user: CurrentUser) -> dict[str, Any]:
    return ArtistService.toggle_follow(db, artist_id=artist_id, user=user)

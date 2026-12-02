from typing import Annotated, Any

from fastapi import APIRouter, Query

from app.services.discover import DiscoverService

router = APIRouter()


@router.get("/")
def get_discover_feed(
    top_songs_limit: Annotated[int, Query(ge=1, le=100)] = 20,
    new_releases_limit: Annotated[int, Query(ge=1, le=100)] = 6,
    mood_playlists_limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> dict[str, Any]:
    """Global discovery feed: trending songs, new releases, and mood playlists.

    Section sizes are request-controlled so clients can ask for a small preview
    (Home) or a larger list (a dedicated browse page).
    """
    return DiscoverService.get_feed(
        top_songs_limit=top_songs_limit,
        new_releases_limit=new_releases_limit,
        mood_playlists_limit=mood_playlists_limit,
    )

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.features.discover.schemas import DiscoverFeed
from app.features.discover.service import DiscoverService

router = APIRouter()

SectionLimit = Annotated[int, Query(ge=1, le=100)]


def get_discover_service() -> DiscoverService:
    return DiscoverService()


@router.get("/")
def get_discover_feed(
    service: Annotated[DiscoverService, Depends(get_discover_service)],
    top_songs_limit: SectionLimit = 20,
    new_releases_limit: SectionLimit = 6,
    mood_playlists_limit: SectionLimit = 20,
) -> DiscoverFeed:
    """Global discovery feed: trending songs, new releases, and mood playlists.

    Section sizes are request-controlled so clients can ask for a small preview
    (Home) or a larger list (a dedicated browse page).
    """
    return service.get_feed(
        top_songs_limit=top_songs_limit,
        new_releases_limit=new_releases_limit,
        mood_playlists_limit=mood_playlists_limit,
    )

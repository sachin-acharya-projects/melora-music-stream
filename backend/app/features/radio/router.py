from typing import Annotated, Literal

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser
from app.features.recommendations.router import RecommendationsServiceDep
from app.features.recommendations.schemas import (
    Mood,
    RadioGenre,
    RadioStation,
    UserSeeds,
)
from app.features.recommendations.service import (
    RADIO_DEFAULT_COUNT,
    RADIO_MAX_COUNT,
    RecommendationsService,
)

router = APIRouter()


@router.get("/")
def generate_radio(
    service: RecommendationsServiceDep,
    current_user: CurrentUser,
    seed_type: Annotated[Literal["genre", "artist", "mood"], Query()],
    seed_value: Annotated[str, Query(min_length=1, max_length=200)],
    count: Annotated[int, Query(ge=1, le=RADIO_MAX_COUNT)] = RADIO_DEFAULT_COUNT,
) -> RadioStation:
    """Generate a shuffled batch of songs from a genre/artist/mood seed.

    ``seed_type="genre"`` accepts a comma-separated list (e.g. ``pop,rock``)
    to mix multiple genres into one station.
    """
    return service.get_radio_songs(
        user_id=current_user.id, seed_type=seed_type, seed_value=seed_value, count=count
    )


@router.get("/genres")
def get_genres() -> list[RadioGenre]:
    """Global genre catalog (from YTMusic) for radio seeding."""
    return RecommendationsService.get_genres()


@router.get("/moods")
def get_moods() -> list[Mood]:
    """List the supported moods for radio seeds."""
    return RecommendationsService.get_moods()


@router.get("/seeds")
def get_seeds(
    service: RecommendationsServiceDep, current_user: CurrentUser
) -> UserSeeds:
    """Return the user's personal radio seeds (genres + top artists)."""
    return service.get_user_seeds(current_user)

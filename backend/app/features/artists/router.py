"""Artist endpoints: browse, detail, discography, follow and YouTube import."""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Query

from app.api.deps import CurrentUser, OptionalUser, SessionDep
from app.core.pagination import Page
from app.features.artists.catalog import ArtistCatalogService
from app.features.artists.discography import ArtistDiscographyService
from app.features.artists.follow import ArtistFollowService
from app.features.artists.identity import enrich_artist_in_background
from app.features.artists.schemas import (
    ArtistAlbums,
    ArtistDetail,
    ArtistListItem,
    ArtistSong,
    FeaturedArtists,
    FollowState,
    RecentlyPlayedSong,
    SuggestedArtist,
    YouTubeArtistImport,
    YouTubeArtistImportResult,
    YouTubeChannelResult,
)
from app.features.artists.suggestions import ArtistSuggestionService
from app.features.artists.youtube_import import YouTubeArtistService

router = APIRouter()


def get_catalog_service(db: SessionDep) -> ArtistCatalogService:
    return ArtistCatalogService(db)


def get_suggestion_service(db: SessionDep) -> ArtistSuggestionService:
    return ArtistSuggestionService(db)


def get_discography_service(db: SessionDep) -> ArtistDiscographyService:
    return ArtistDiscographyService(db)


def get_follow_service(db: SessionDep) -> ArtistFollowService:
    return ArtistFollowService(db)


def get_youtube_artist_service(db: SessionDep) -> YouTubeArtistService:
    return YouTubeArtistService(db)


CatalogDep = Annotated[ArtistCatalogService, Depends(get_catalog_service)]
SuggestionsDep = Annotated[ArtistSuggestionService, Depends(get_suggestion_service)]
DiscographyDep = Annotated[ArtistDiscographyService, Depends(get_discography_service)]
FollowDep = Annotated[ArtistFollowService, Depends(get_follow_service)]
YouTubeArtistsDep = Annotated[YouTubeArtistService, Depends(get_youtube_artist_service)]


@router.get("/")
def get_artists(
    service: CatalogDep,
    user: CurrentUser,
    search: Annotated[str | None, Query(max_length=100)] = None,
    sort_by: Annotated[
        str,
        Query(pattern="^(name|follower_count|monthly_listeners|created_at|plays)$"),
    ] = "follower_count",
    order: Annotated[str, Query(pattern="^(asc|desc)$")] = "desc",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 50,
    source: Annotated[str | None, Query(pattern="^(youtube)$")] = None,
) -> Page[ArtistListItem]:
    return service.get_all_artists(
        user,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
        source=source,
    )


@router.get("/featured")
def get_featured_artists(service: SuggestionsDep, user: CurrentUser) -> FeaturedArtists:
    return service.get_featured_artists(user)


@router.get("/suggested")
def get_suggested_artists(
    service: SuggestionsDep,
    user: CurrentUser,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> Page[SuggestedArtist]:
    return service.get_suggested_artists(user.id, page=page, page_size=page_size)


@router.get("/following")
def get_following_artists(
    service: CatalogDep,
    user: CurrentUser,
    search: Annotated[str | None, Query(max_length=100)] = None,
    source: Annotated[str | None, Query(pattern="^(youtube|platform)$")] = None,
) -> list[ArtistListItem]:
    return service.get_following_artists(user, search=search, source=source)


@router.get("/youtube/search")
def search_youtube_artists(
    service: YouTubeArtistsDep,
    _: CurrentUser,
    q: Annotated[str, Query(min_length=1, max_length=100)],
    limit: Annotated[int, Query(ge=1, le=20)] = 6,
) -> Page[YouTubeChannelResult]:
    return service.search(query=q, limit=limit)


@router.post("/youtube/import")
def import_youtube_artist(
    data: YouTubeArtistImport,
    service: YouTubeArtistsDep,
    _: CurrentUser,
) -> YouTubeArtistImportResult:
    return service.import_artist(data)


@router.get("/{slug}")
def get_artist(
    service: CatalogDep,
    user: OptionalUser,
    slug: str,
    background_tasks: BackgroundTasks,
) -> ArtistDetail:
    """Artist detail. MusicBrainz enrichment runs after the response, so
    enriched fields appear on the next load."""
    result = service.get_artist_by_slug(slug, user)
    if not result.is_enriched:
        background_tasks.add_task(enrich_artist_in_background, result.id)
    return result


@router.get("/{slug}/recently-played")
def get_artist_recently_played(
    service: CatalogDep,
    user: CurrentUser,
    slug: str,
    limit: Annotated[int, Query(ge=1, le=500)] = 10,
) -> list[RecentlyPlayedSong]:
    return service.get_recently_played(slug, user.id, limit=limit)


@router.get("/{slug}/songs")
def get_artist_songs(service: DiscographyDep, slug: str) -> list[ArtistSong]:
    return service.get_artist_songs(slug)


@router.get("/{slug}/albums")
def get_artist_albums(service: DiscographyDep, slug: str) -> ArtistAlbums:
    return service.get_artist_albums(slug)


@router.post("/{artist_id}/follow")
def toggle_follow(artist_id: str, service: FollowDep, user: CurrentUser) -> FollowState:
    return service.toggle_follow(artist_id=artist_id, user=user)

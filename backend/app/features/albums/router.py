"""Album library endpoints: favorite albums and read their details."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import CurrentUser, OptionalUser, SessionDep
from app.features.albums.schemas import (
    AlbumDetail,
    AlbumFavoriteCreate,
    AlbumWithRelease,
    FavoriteAlbum,
    OkResponse,
)
from app.features.albums.service import AlbumService

router = APIRouter()


def get_album_service(db: SessionDep) -> AlbumService:
    return AlbumService(db)


AlbumServiceDep = Annotated[AlbumService, Depends(get_album_service)]


@router.get("/favorites")
def list_favorite_albums(
    service: AlbumServiceDep, current_user: CurrentUser
) -> list[FavoriteAlbum]:
    """All albums the user has favorited, newest first."""
    return service.list_favorites(user_id=current_user.id)


@router.post("/{browse_id}/favorite")
def favorite_album(
    browse_id: str,
    service: AlbumServiceDep,
    current_user: CurrentUser,
    payload: AlbumFavoriteCreate | None = None,
) -> AlbumWithRelease:
    """Add an album to the user's favorites. Metadata may be supplied by the
    client to avoid an extra lookup."""
    return service.favorite(
        user_id=current_user.id, browse_id=browse_id, payload=payload
    )


@router.delete("/{browse_id}/favorite")
def unfavorite_album(
    browse_id: str, service: AlbumServiceDep, current_user: CurrentUser
) -> OkResponse:
    service.unfavorite(user_id=current_user.id, browse_id=browse_id)
    return OkResponse()


@router.get("/{browse_id}")
def get_album(
    browse_id: str, service: AlbumServiceDep, current_user: OptionalUser
) -> AlbumDetail:
    """Album metadata plus its track list, with the user's favorite flag."""
    return service.get_detail(
        user_id=current_user.id if current_user else None, browse_id=browse_id
    )

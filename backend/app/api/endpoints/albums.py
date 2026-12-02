"""Album library endpoints: favorite albums and read their details."""

from __future__ import annotations

from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException
from fastapi_pagination import Page  # noqa: TC002

# FastAPI resolves these annotations at runtime for OpenAPI/DI.
from app.api.deps import CurrentUser, OptionalUser, SessionDep  # noqa: TC001
from app.core.pagination import PaginationParams  # noqa: TC001
from app.schemas.album import AlbumFavoriteCreate  # noqa: TC001
from app.schemas.responses import FavoriteAlbumResponse  # noqa: TC001
from app.services.albums import album_service

router = APIRouter()


@router.get("/favorites")
def list_favorite_albums(
    db: SessionDep,
    current_user: CurrentUser,
    pagination: Annotated[PaginationParams, Depends()],
) -> Page[FavoriteAlbumResponse]:
    """All albums the user has favorited, newest first."""
    return album_service.list_favorites(db, user_id=current_user.id, params=pagination)


@router.post("/{browse_id}/favorite")
def favorite_album(
    browse_id: str,
    db: SessionDep,
    current_user: CurrentUser,
    payload: AlbumFavoriteCreate | None = None,
) -> dict[str, Any]:
    """Add an album to the user's favorites. Metadata may be supplied by the
    client to avoid an extra lookup."""
    return album_service.favorite(
        db,
        user_id=current_user.id,
        browse_id=browse_id,
        payload=payload.model_dump() if payload else None,
    )


@router.delete("/{browse_id}/favorite")
def unfavorite_album(
    browse_id: str, db: SessionDep, current_user: CurrentUser
) -> dict[str, Any]:
    removed = album_service.unfavorite(db, user_id=current_user.id, browse_id=browse_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Album not in favorites")
    return {"ok": True}


@router.get("/{browse_id}")
def get_album(
    browse_id: str, db: SessionDep, current_user: OptionalUser
) -> dict[str, Any]:
    """Album metadata plus its track list, with the user's favorite flag."""
    detail = album_service.get_detail(
        db, user_id=current_user.id if current_user else None, browse_id=browse_id
    )
    if detail is None:
        raise HTTPException(status_code=404, detail="Album not found")
    return detail

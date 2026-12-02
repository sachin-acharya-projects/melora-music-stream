from typing import Literal

from pydantic import BaseModel

from app.features.playlists.models import CollaboratorRole, PlaylistVisibility


class PlaylistCreate(BaseModel):
    name: str
    description: str | None = None
    visibility: PlaylistVisibility = PlaylistVisibility.PRIVATE


class PlaylistUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    visibility: PlaylistVisibility | None = None
    is_collaborative: bool | None = None


class CollaboratorCreate(BaseModel):
    user_id: str
    role: CollaboratorRole = CollaboratorRole.EDITOR


class PlaylistImport(BaseModel):
    url: str
    name: str | None = None
    id: str | None = None


class PlaylistReorder(BaseModel):
    song_ids: list[str]


class PlaylistPreferencesUpdate(BaseModel):
    sort_by: (
        Literal["position", "title", "uploader", "duration", "created_at"] | None
    ) = None
    sort_order: Literal["asc", "desc"] | None = None
    is_paginated: bool | None = None
    view_mode: Literal["grid", "list"] | None = None


class PlaylistCollectionSortUpdate(BaseModel):
    sort_by: Literal["name", "created_at"]
    order: Literal["asc", "desc"]

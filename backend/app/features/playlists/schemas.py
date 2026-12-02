from typing import Literal

from pydantic import BaseModel, ConfigDict, HttpUrl, field_validator

from app.features.playlists.models import CollaboratorRole, PlaylistVisibility

# Hosts a playlist import may point at. Anything else is rejected with 422 so
# the server never asks yt-dlp to fetch arbitrary URLs.
YOUTUBE_IMPORT_HOSTS = frozenset(
    {
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
        "youtu.be",
    }
)


def is_youtube_url(url: HttpUrl) -> bool:
    return (url.host or "").lower() in YOUTUBE_IMPORT_HOSTS


# -- requests ---------------------------------------------------------------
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
    url: HttpUrl
    name: str | None = None
    id: str | None = None

    @field_validator("url")
    @classmethod
    def _youtube_only(cls, url: HttpUrl) -> HttpUrl:
        if not is_youtube_url(url):
            msg = "URL must be a YouTube link"
            raise ValueError(msg)
        return url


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


# -- responses --------------------------------------------------------------
class PlaylistSongOut(BaseModel):
    """A song inside a playlist (same shape as ``SongService.serialize``)."""

    id: str
    title: str | None = None
    uploader: str | None = None
    thumbnail: str | None = None
    duration: int | None = None
    is_featured: bool = False
    is_published: bool = True
    created_at: str | None = None


class PlaylistBase(BaseModel):
    """Scalar fields shared by playlist list and detail responses."""

    id: str
    name: str
    created_at: str | None = None
    visibility: str
    description: str | None = None
    cover_image_url: str | None = None
    source_url: str | None = None
    follower_count: int = 0
    is_collaborative: bool = False
    is_owner: bool = False
    is_editor: bool = False
    is_following: bool = False


class PlaylistSummary(PlaylistBase):
    """A playlist card: counts and the first few thumbnails, no song array."""

    song_count: int
    total_duration: int
    thumbnails: list[str]


class PlaylistDetail(PlaylistBase):
    thumbnails: list[str]
    songs: list[PlaylistSongOut]
    total: int
    total_songs: int
    total_duration: int


class PlaylistOption(BaseModel):
    id: str
    name: str


class CollectionSort(BaseModel):
    model_config = ConfigDict(extra="allow")

    sort_by: str
    order: str


class PlaylistPreferences(BaseModel):
    sort_by: str
    sort_order: str
    is_paginated: bool
    view_mode: str


class MessageResponse(BaseModel):
    message: str


class PlaylistCreated(BaseModel):
    message: str
    id: str
    name: str


class PlaylistUpdated(BaseModel):
    message: str
    id: str
    name: str
    visibility: str
    description: str | None = None
    is_collaborative: bool | None = None


class FollowState(BaseModel):
    is_following: bool
    follower_count: int


class CollaborativeState(BaseModel):
    is_collaborative: bool


class CollaboratorOut(BaseModel):
    user_id: str
    role: str
    username: str | None = None
    display_name: str | None = None
    avatar_url: str | None = None


class CollaboratorChanged(BaseModel):
    message: str
    user_id: str
    role: str


class SongAdded(BaseModel):
    message: str
    playlist_id: str


class SongsAdded(BaseModel):
    message: str
    playlist_id: str
    count: int


class PlaylistReordered(BaseModel):
    message: str
    count: int


class PlaylistImported(BaseModel):
    message: str
    count: int
    playlist_id: str


class ShareToken(BaseModel):
    token: str


class SharedPlaylist(BaseModel):
    id: str
    name: str
    created_at: str | None = None
    songs: list[PlaylistSongOut]

from datetime import datetime

from pydantic import BaseModel, Field

from app.features.songs.schemas import SongOut


class AlbumFavoriteCreate(BaseModel):
    """Optional metadata snapshot for an album, supplied by the client when it
    already has the data from a search result so no extra YTMusic lookup is
    needed to save the library entry.
    """

    title: str | None = Field(default=None, max_length=300)
    artist_name: str | None = Field(default=None, max_length=300)
    year: int | None = Field(default=None, ge=1000, le=3000)
    thumbnail_url: str | None = Field(default=None, max_length=2000)
    audio_playlist_id: str | None = Field(default=None, max_length=100)


class AlbumReleaseRef(BaseModel):
    """The canonical release a saved album is linked to (flat, no relations)."""

    model_config = {"from_attributes": True}

    id: str
    artist_id: str
    release_type: str
    title: str
    cover_image_url: str | None = None
    release_date: datetime | None = None
    year: int | None = None
    browse_id: str | None = None
    audio_playlist_id: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class AlbumResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: str
    browse_id: str
    audio_playlist_id: str | None = None
    title: str
    artist_name: str | None = None
    artist_id: str | None = None
    thumbnail_url: str | None = None
    year: int | None = None
    release_id: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class AlbumWithRelease(AlbumResponse):
    """Album as returned by favorite/detail (includes the linked release)."""

    release: AlbumReleaseRef | None = None


class FavoriteAlbum(BaseModel):
    """A favorited album with the favorited-at timestamp."""

    album: AlbumResponse
    favorited_at: datetime


class AlbumDetail(BaseModel):
    album: AlbumWithRelease
    tracks: list[SongOut]
    is_favorite: bool


class OkResponse(BaseModel):
    ok: bool = True

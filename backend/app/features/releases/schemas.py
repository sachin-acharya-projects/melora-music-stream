from pydantic import BaseModel


class ReleaseArtist(BaseModel):
    id: str
    name: str
    slug: str
    thumbnail: str | None = None


class ReleaseItem(BaseModel):
    id: str
    artist: ReleaseArtist
    release_type: str
    title: str
    cover_image_url: str | None = None
    release_date: str | None = None
    year: int | None = None
    browse_id: str | None = None
    audio_playlist_id: str | None = None
    is_new: bool


class ReleasePage(BaseModel):
    total: int
    items: list[ReleaseItem]

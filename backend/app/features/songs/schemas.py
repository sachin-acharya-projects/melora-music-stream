from pydantic import BaseModel, ConfigDict


class Song(BaseModel):
    """Song payload accepted from clients (queue sync, playlist adds...)."""

    id: str
    title: str
    uploader: str
    thumbnail: str
    duration: int | None = 0


class SongOut(BaseModel):
    """A playable song as returned by catalog/provider endpoints.

    Extra keys from providers (``created_at``, ``played_at``...) are passed
    through unchanged so response shapes stay exactly as before.
    """

    model_config = ConfigDict(extra="allow")

    id: str | None = None
    title: str | None = None
    uploader: str | None = None
    thumbnail: str | None = None
    duration: int | None = None


class LibrarySong(SongOut):
    """A library song (``SongService.serialize``)."""

    is_featured: bool = False
    is_published: bool = True
    created_at: str | None = None

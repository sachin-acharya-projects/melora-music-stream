from pydantic import BaseModel, ConfigDict, Field


class Song(BaseModel):
    """Song payload accepted from clients (queue sync, playlist adds...)."""

    # Generous caps: real provider data is far smaller (YouTube titles are
    # <= 100 chars); these only bound what a client can make us store.
    id: str = Field(min_length=1, max_length=128)
    title: str = Field(max_length=1000)
    uploader: str = Field(max_length=500)
    thumbnail: str = Field(max_length=2048)
    duration: int | None = Field(default=0, ge=0)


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

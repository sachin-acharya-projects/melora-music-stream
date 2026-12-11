from pydantic import BaseModel, ConfigDict

from app.features.songs.schemas import SongOut


class SearchItem(BaseModel):
    """An artist/album/playlist/top-result row (provider keys passed through)."""

    model_config = ConfigDict(extra="allow")


class SearchResults(BaseModel):
    top_result: SearchItem | None = None
    artists: list[SearchItem] = []
    songs: list[SongOut] = []
    albums: list[SearchItem] = []
    playlists: list[SearchItem] = []
    videos: list[SongOut] = []
    cached: bool = False


class SearchHistoryEntry(BaseModel):
    id: str
    query: str
    searched_at: str


class DeletedCount(BaseModel):
    deleted: int


class OkResponse(BaseModel):
    ok: bool = True

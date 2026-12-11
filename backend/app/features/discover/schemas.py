from pydantic import BaseModel, ConfigDict

from app.features.songs.schemas import SongOut


class DiscoverAlbum(BaseModel):
    model_config = ConfigDict(extra="allow")

    audio_playlist_id: str | None = None
    browse_id: str | None = None
    title: str | None = None
    artists: list[str] = []
    thumbnail: str | None = None
    songs: list[SongOut] = []


class DiscoverPlaylist(BaseModel):
    model_config = ConfigDict(extra="allow")

    playlistId: str | None = None  # noqa: N815 - provider field name kept as-is
    title: str | None = None
    thumbnail: str | None = None
    category: str | None = None
    songs: list[SongOut] = []


class DiscoverFeed(BaseModel):
    top_songs: list[SongOut]
    new_releases: list[DiscoverAlbum]
    mood_playlists: list[DiscoverPlaylist]

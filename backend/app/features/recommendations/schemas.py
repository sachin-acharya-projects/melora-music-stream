from pydantic import BaseModel, ConfigDict

from app.features.songs.schemas import SongOut
from app.features.stats.schemas import NamedPlays


class Mood(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    label: str
    genres: list[str]


class GenrePlaylist(BaseModel):
    id: str
    title: str
    thumbnail: str


class RadioGenre(BaseModel):
    name: str
    playlists: list[GenrePlaylist]


class UserSeeds(BaseModel):
    genres: list[str]
    top_artists: list[NamedPlays]


class RadioStation(BaseModel):
    seed_type: str
    seed_value: str
    count: int
    songs: list[SongOut]

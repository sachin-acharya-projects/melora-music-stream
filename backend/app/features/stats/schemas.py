from pydantic import BaseModel

from app.features.songs.schemas import SongSummary


class DailyPlays(BaseModel):
    date: str
    plays: int


class StatsSong(SongSummary):
    pass


class TopSong(BaseModel):
    count: int
    song: StatsSong


class NamedPlays(BaseModel):
    """A top artist or genre with its play count."""

    name: str
    plays: int


class UserStats(BaseModel):
    total_plays: int
    total_play_time: int
    plays_last_30_days: list[DailyPlays]
    top_songs: list[TopSong]
    top_artists: list[NamedPlays]
    genres: list[NamedPlays]
    cached: bool

from datetime import datetime

from pydantic import BaseModel

from app.features.songs.schemas import Song, SongSummary


class HistoryRecordCreate(BaseModel):
    song: Song
    played_at: datetime | None = None
    play_duration: int | None = None
    context_playlist_id: str | None = None


class HistoryUpdate(BaseModel):
    play_duration: int | None = None


class HistorySong(SongSummary):
    pass


class HistoryEntry(BaseModel):
    id: str
    played_at: str | None = None
    play_duration: int | None = None
    context_playlist_id: str | None = None
    song: HistorySong | None = None


class HistoryPage(BaseModel):
    total: int
    items: list[HistoryEntry]


class RecentlyPlayedPage(HistoryPage):
    page: int
    page_size: int

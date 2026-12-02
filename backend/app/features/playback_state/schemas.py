from pydantic import BaseModel

from app.features.songs.schemas import Song


class PlaybackState(BaseModel):
    last_song_id: str | None = None
    current_queue: list[Song] = []
    recent_songs: list[Song] = []
    last_playlist_id: str | None = None


class QueuedSong(BaseModel):
    id: str
    title: str | None = None
    uploader: str | None = None
    thumbnail: str | None = None
    duration: int | None = None
    created_at: str | None = None


class PlaybackStateOut(BaseModel):
    last_song_id: str | None = None
    current_queue: list[QueuedSong] = []
    recent_songs: list[QueuedSong] = []
    last_playlist_id: str | None = None


class MessageResponse(BaseModel):
    message: str

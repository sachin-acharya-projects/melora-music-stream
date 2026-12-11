from pydantic import BaseModel, Field

from app.features.songs.schemas import Song

# Bounds on a client-sent state payload. The web player keeps 50 recent songs;
# the queue can hold whole playlists, so its cap is deliberately generous.
MAX_QUEUE_SONGS = 5000
MAX_RECENT_SONGS = 200


class PlaybackState(BaseModel):
    last_song_id: str | None = Field(default=None, max_length=128)
    current_queue: list[Song] = Field(default=[], max_length=MAX_QUEUE_SONGS)
    recent_songs: list[Song] = Field(default=[], max_length=MAX_RECENT_SONGS)
    last_playlist_id: str | None = Field(default=None, max_length=128)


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

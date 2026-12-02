from pydantic import BaseModel

from app.features.songs.schemas import Song


class PlaybackState(BaseModel):
    last_song_id: str | None = None
    current_queue: list[Song] = []
    recent_songs: list[Song] = []
    last_playlist_id: str | None = None

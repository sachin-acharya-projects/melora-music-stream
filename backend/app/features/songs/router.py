from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import SessionDep
from app.features.songs.lyrics import LyricsService, lyrics_service
from app.features.songs.lyrics_schemas import LyricsResponse
from app.features.songs.schemas import SongOut
from app.features.songs.service import SongService

router = APIRouter()


def get_song_service(db: SessionDep) -> SongService:
    return SongService(db)


def get_lyrics_service() -> LyricsService:
    return lyrics_service


@router.get("/{song_id}/related")
def get_related_songs(
    song_id: str,
    service: Annotated[SongService, Depends(get_song_service)],
    limit: Annotated[int, Query(ge=1, le=50)] = 6,
) -> list[SongOut]:
    """Songs similar to ``song_id``.

    Prefers songs from the same uploader already in the library; when those
    don't fill ``limit``, tops up with YouTube Music's own suggestions.
    """
    return service.related(song_id, limit=limit)


@router.get("/{song_id}/lyrics")
def get_song_lyrics(
    song_id: str,
    db: SessionDep,
    lyrics: Annotated[LyricsService, Depends(get_lyrics_service)],
) -> LyricsResponse:
    return lyrics.get_lyrics_for_song(db, song_id)

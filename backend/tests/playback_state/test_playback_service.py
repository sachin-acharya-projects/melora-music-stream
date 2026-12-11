import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.features.playback_state.schemas import (
    MAX_QUEUE_SONGS,
    MAX_RECENT_SONGS,
    PlaybackState,
)
from app.features.playback_state.service import PlaybackService
from app.features.songs.schemas import Song


class TestGetPlaybackState:
    def test_empty_state(self, db: Session) -> None:
        result = PlaybackService(db).get_playback_state(user_id="user-1")
        assert result.last_song_id is None
        assert result.current_queue == []
        assert result.recent_songs == []
        assert result.last_playlist_id is None


class TestUpsertPlaybackState:
    def test_creates_state(self, db: Session) -> None:
        data = PlaybackState(
            last_song_id="song-1",
            current_queue=[
                Song(
                    id="song-1",
                    title="Song 1",
                    uploader="A",
                    thumbnail="t",
                    duration=100,
                )
            ],
            recent_songs=[],
            last_playlist_id="playlist-1",
        )
        PlaybackService(db).upsert_playback_state(user_id="user-1", data=data)

        result = PlaybackService(db).get_playback_state(user_id="user-1")
        assert result.last_song_id == "song-1"
        assert len(result.current_queue) == 1
        assert result.current_queue[0].id == "song-1"
        assert result.last_playlist_id == "playlist-1"

    def test_updates_existing_state(self, db: Session) -> None:
        data1 = PlaybackState(
            last_song_id="song-1",
            current_queue=[
                Song(
                    id="song-1",
                    title="Song 1",
                    uploader="A",
                    thumbnail="t",
                    duration=100,
                )
            ],
        )
        PlaybackService(db).upsert_playback_state(user_id="user-1", data=data1)

        data2 = PlaybackState(
            last_song_id="song-2",
            current_queue=[
                Song(
                    id="song-2",
                    title="Song 2",
                    uploader="B",
                    thumbnail="t",
                    duration=200,
                )
            ],
            recent_songs=[
                Song(
                    id="song-1",
                    title="Song 1",
                    uploader="A",
                    thumbnail="t",
                    duration=100,
                )
            ],
        )
        PlaybackService(db).upsert_playback_state(user_id="user-1", data=data2)

        result = PlaybackService(db).get_playback_state(user_id="user-1")
        assert result.last_song_id == "song-2"
        assert len(result.current_queue) == 1
        assert result.current_queue[0].id == "song-2"
        assert len(result.recent_songs) == 1
        assert result.recent_songs[0].id == "song-1"

    def test_per_user_isolation(self, db: Session) -> None:
        data1 = PlaybackState(last_song_id="song-1")
        data2 = PlaybackState(last_song_id="song-2")

        PlaybackService(db).upsert_playback_state(user_id="user-1", data=data1)
        PlaybackService(db).upsert_playback_state(user_id="user-2", data=data2)

        result1 = PlaybackService(db).get_playback_state(user_id="user-1")
        result2 = PlaybackService(db).get_playback_state(user_id="user-2")
        assert result1.last_song_id == "song-1"
        assert result2.last_song_id == "song-2"

    def test_duplicate_song_in_queue_and_recent_is_deduped(self, db: Session) -> None:
        song = Song(
            id="song-dup",
            title="Dup",
            uploader="A",
            thumbnail="t",
            duration=100,
        )
        data = PlaybackState(
            last_song_id="song-dup",
            current_queue=[song, song],
            recent_songs=[song],
        )
        PlaybackService(db).upsert_playback_state(user_id="user-1", data=data)

        result = PlaybackService(db).get_playback_state(user_id="user-1")
        assert len(result.current_queue) == 2
        assert len(result.recent_songs) == 1

    def test_reupsert_refreshes_zero_duration(self, db: Session) -> None:
        stale = Song(
            id="song-heal",
            title="Song",
            uploader="A",
            thumbnail="t",
            duration=0,
        )
        PlaybackService(db).upsert_playback_state(
            user_id="user-1",
            data=PlaybackState(last_song_id="song-heal", current_queue=[stale]),
        )

        fresh = Song(
            id="song-heal",
            title="Song (Remastered)",
            uploader="A",
            thumbnail="t",
            duration=245,
        )
        PlaybackService(db).upsert_playback_state(
            user_id="user-1",
            data=PlaybackState(last_song_id="song-heal", current_queue=[fresh]),
        )

        result = PlaybackService(db).get_playback_state(user_id="user-1")
        # The missing (zero) duration heals; the existing title is kept.
        assert result.current_queue[0].duration == 245
        assert result.current_queue[0].title == "Song"

    def test_client_payload_cannot_overwrite_shared_song(self, db: Session) -> None:
        original = Song(
            id="song-shared",
            title="Real Title",
            uploader="Real Artist",
            thumbnail="https://i.ytimg.com/vi/x/hq.jpg",
            duration=200,
        )
        PlaybackService(db).upsert_playback_state(
            user_id="user-1",
            data=PlaybackState(last_song_id="song-shared", current_queue=[original]),
        )

        tampered = Song(
            id="song-shared",
            title="Defaced",
            uploader="Attacker",
            thumbnail="https://evil.example/x.jpg",
            duration=1,
        )
        PlaybackService(db).upsert_playback_state(
            user_id="user-2",
            data=PlaybackState(last_song_id="song-shared", current_queue=[tampered]),
        )

        song = PlaybackService(db).get_playback_state(user_id="user-1").current_queue[0]
        assert (song.title, song.uploader, song.thumbnail, song.duration) == (
            "Real Title",
            "Real Artist",
            "https://i.ytimg.com/vi/x/hq.jpg",
            200,
        )


class TestPlaybackPayloadLimits:
    def test_oversized_song_fields_are_rejected(self) -> None:
        with pytest.raises(ValidationError):
            Song(id="s", title="x" * 1001, uploader="a", thumbnail="t")
        with pytest.raises(ValidationError):
            Song(id="s" * 129, title="t", uploader="a", thumbnail="t")
        with pytest.raises(ValidationError):
            Song(id="s", title="t", uploader="a", thumbnail="t", duration=-1)

    def test_oversized_queue_is_rejected(self) -> None:
        song = Song(id="s", title="t", uploader="a", thumbnail="t")
        with pytest.raises(ValidationError):
            PlaybackState.model_validate(
                {"recent_songs": [song.model_dump()] * (MAX_RECENT_SONGS + 1)}
            )
        assert (
            len(
                PlaybackState.model_validate(
                    {"current_queue": [song.model_dump()] * MAX_QUEUE_SONGS}
                ).current_queue
            )
            == MAX_QUEUE_SONGS
        )

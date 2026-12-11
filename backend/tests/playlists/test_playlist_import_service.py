from typing import Any

import pytest
from sqlalchemy.orm import Session

from app.core.exceptions import DomainError
from app.features.playlists.importer import PlaylistImportService
from app.features.playlists.models import PlaylistModel
from app.features.playlists.schemas import PlaylistImport
from app.features.users.models import UserModel
from app.integrations.youtube.ytdlp import YouTubeError, youtube_service


def _entry(video_id: str | None, title: str) -> dict[str, Any]:
    return {
        "id": video_id,
        "title": title,
        "uploader": "Test Channel",
        "thumbnail": "http://example.com/thumb.jpg",
        "duration": 180,
    }


class TestImportPlaylist:
    def test_import_deduplicates_repeated_videos(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        monkeypatch.setattr(
            youtube_service,
            "extract_playlist_info",
            lambda url: [_entry("song-1", "One"), _entry("song-1", "One")],
        )

        result = PlaylistImportService(db).import_playlist(
            PlaylistImport.model_validate(
                {"url": "https://youtube.com/playlist?list=abc", "name": "Mix"}
            ),
            test_user,
        )

        assert result.count == 1
        playlist = db.query(PlaylistModel).filter(PlaylistModel.name == "Mix").first()
        assert playlist is not None
        assert len(playlist.songs) == 1
        assert playlist.songs[0].id == "song-1"

    def test_import_skips_entries_without_id(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        monkeypatch.setattr(
            youtube_service,
            "extract_playlist_info",
            lambda url: [
                _entry("song-1", "One"),
                _entry(None, "Broken"),
                _entry("song-2", "Two"),
            ],
        )

        result = PlaylistImportService(db).import_playlist(
            PlaylistImport.model_validate(
                {"url": "https://youtube.com/playlist?list=abc", "name": "Mix"}
            ),
            test_user,
        )

        assert result.count == 2
        playlist = db.query(PlaylistModel).filter(PlaylistModel.name == "Mix").first()
        assert playlist is not None
        assert {song.id for song in playlist.songs} == {"song-1", "song-2"}

    def test_import_into_existing_playlist_is_idempotent(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        playlist = PlaylistModel(name="Mix", user_id=test_user.id)
        db.add(playlist)
        db.commit()
        db.refresh(playlist)

        monkeypatch.setattr(
            youtube_service,
            "extract_playlist_info",
            lambda url: [_entry("song-1", "One"), _entry("song-2", "Two")],
        )

        first = PlaylistImportService(db).import_playlist(
            PlaylistImport.model_validate(
                {"url": "https://youtube.com/playlist?list=abc", "id": playlist.id}
            ),
            test_user,
        )
        assert first.count == 2

        second = PlaylistImportService(db).import_playlist(
            PlaylistImport.model_validate(
                {"url": "https://youtube.com/playlist?list=abc", "id": playlist.id}
            ),
            test_user,
        )
        assert second.count == 0

        db.refresh(playlist)
        assert len(playlist.songs) == 2


class TestSyncPlaylist:
    def test_sync_requires_source_url(self, db: Session, test_user: UserModel) -> None:
        playlist = PlaylistModel(name="Mix", user_id=test_user.id)
        db.add(playlist)
        db.commit()
        db.refresh(playlist)

        with pytest.raises(DomainError) as exc:
            PlaylistImportService(db).sync_playlist(
                playlist_id=playlist.id, user=test_user
            )
        assert exc.value.status_code == 400

    def test_sync_adds_new_songs_from_source(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        playlist = PlaylistModel(
            name="Mix",
            user_id=test_user.id,
            source_url="https://youtube.com/playlist?list=abc",
        )
        db.add(playlist)
        db.commit()
        db.refresh(playlist)

        monkeypatch.setattr(
            youtube_service,
            "extract_playlist_info",
            lambda url: [_entry("song-1", "One"), _entry("song-2", "Two")],
        )

        result = PlaylistImportService(db).sync_playlist(
            playlist_id=playlist.id, user=test_user
        )
        assert result.count == 2

        db.refresh(playlist)
        assert len(playlist.songs) == 2

    def test_import_records_source_url(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        monkeypatch.setattr(
            youtube_service,
            "extract_playlist_info",
            lambda url: [_entry("song-1", "One")],
        )

        PlaylistImportService(db).import_playlist(
            PlaylistImport.model_validate(
                {"url": "https://youtube.com/playlist?list=abc", "name": "Mix"}
            ),
            test_user,
        )
        playlist = db.query(PlaylistModel).filter(PlaylistModel.name == "Mix").first()
        assert playlist is not None
        assert playlist.source_url == "https://youtube.com/playlist?list=abc"

    def test_import_returns_502_when_extraction_fails(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        def boom(url: str):
            raise YouTubeError("boom")

        monkeypatch.setattr(youtube_service, "extract_playlist_info", boom)

        with pytest.raises(DomainError) as exc:
            PlaylistImportService(db).import_playlist(
                PlaylistImport.model_validate(
                    {"url": "https://youtube.com/playlist?list=abc", "name": "Mix"}
                ),
                test_user,
            )
        assert exc.value.status_code == 502
        assert (
            db.query(PlaylistModel).filter(PlaylistModel.name == "Mix").first() is None
        )

    def test_import_returns_400_when_no_songs_resolved(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        monkeypatch.setattr(
            youtube_service,
            "extract_playlist_info",
            lambda url: [],
        )

        with pytest.raises(DomainError) as exc:
            PlaylistImportService(db).import_playlist(
                PlaylistImport.model_validate(
                    {"url": "https://youtube.com/playlist?list=abc", "name": "Mix"}
                ),
                test_user,
            )
        assert exc.value.status_code == 400
        assert (
            db.query(PlaylistModel).filter(PlaylistModel.name == "Mix").first() is None
        )

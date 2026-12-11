"""Regression tests for playlist import URL validation and search escaping."""

import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError
from app.core.messages import Messages
from app.features.playlists.importer import PlaylistImportService
from app.features.playlists.models import PlaylistModel
from app.features.playlists.schemas import PlaylistImport
from app.features.playlists.service import PlaylistService
from app.features.playlists.songs import PlaylistSongService
from app.features.songs.schemas import Song
from app.features.users.models import UserModel
from app.integrations.youtube.ytdlp import YouTubeError, youtube_service

BASE = "/api/v1/playlists"

YOUTUBE_URLS = [
    "https://youtube.com/playlist?list=abc",
    "https://www.youtube.com/playlist?list=abc",
    "https://m.youtube.com/playlist?list=abc",
    "https://music.youtube.com/playlist?list=abc",
    "https://youtu.be/dQw4w9WgXcQ",
    "http://WWW.YouTube.com/watch?v=dQw4w9WgXcQ",
]

REJECTED_URLS = [
    "https://example.com/playlist?list=abc",
    "https://youtube.com.evil.example/playlist?list=abc",
    "https://evilyoutube.com/playlist?list=abc",
    "http://127.0.0.1:8000/admin",
    "file:///etc/passwd",
    "youtube.com/playlist?list=abc",
    "not a url",
]


class TestImportUrlValidation:
    @pytest.mark.parametrize("url", YOUTUBE_URLS)
    def test_accepts_youtube_hosts(self, url: str) -> None:
        assert (
            PlaylistImport.model_validate({"url": url, "name": "Mix"}).url.host
            is not None
        )

    @pytest.mark.parametrize("url", REJECTED_URLS)
    def test_rejects_other_urls(self, url: str) -> None:
        with pytest.raises(ValidationError):
            PlaylistImport.model_validate({"url": url, "name": "Mix"})

    @pytest.mark.parametrize("url", REJECTED_URLS)
    def test_endpoint_returns_422_without_calling_youtube(
        self, client, auth_headers, monkeypatch, url: str
    ) -> None:
        def fail(_url: str) -> list[dict[str, object]]:
            pytest.fail("youtube must not be called")

        monkeypatch.setattr(youtube_service, "extract_playlist_info", fail)
        response = client.post(
            f"{BASE}/import", json={"url": url, "name": "Mix"}, headers=auth_headers
        )
        assert response.status_code == 422

    def test_endpoint_imports_youtube_url(
        self, client, auth_headers, monkeypatch
    ) -> None:
        monkeypatch.setattr(
            youtube_service,
            "extract_playlist_info",
            lambda url: [
                {
                    "id": "vid-1",
                    "title": "One",
                    "uploader": "Chan",
                    "thumbnail": "",
                    "duration": 10,
                }
            ],
        )
        response = client.post(
            f"{BASE}/import",
            json={"url": "https://music.youtube.com/playlist?list=abc", "name": "Mix"},
            headers=auth_headers,
        )
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["message"] == "Imported"
        assert body["count"] == 1
        assert body["playlist_id"]

    def test_upstream_failure_hides_exception_text(
        self, client, auth_headers, monkeypatch
    ) -> None:
        def boom(url: str) -> list[dict[str, object]]:
            msg = "secret internal yt-dlp detail"
            raise YouTubeError(msg)

        monkeypatch.setattr(youtube_service, "extract_playlist_info", boom)
        response = client.post(
            f"{BASE}/import",
            json={"url": "https://youtube.com/playlist?list=abc", "name": "Mix"},
            headers=auth_headers,
        )
        assert response.status_code == 502
        assert response.json() == {"detail": Messages.PLAYLIST_IMPORT_FAILED}

    def test_sync_rejects_legacy_non_youtube_source(
        self, db: Session, test_user: UserModel, monkeypatch
    ) -> None:
        playlist = PlaylistModel(
            name="Legacy",
            user_id=test_user.id,
            source_url="https://example.com/playlist?list=abc",
        )
        db.add(playlist)
        db.commit()

        def fail(_url: str) -> list[dict[str, object]]:
            pytest.fail("youtube must not be called")

        monkeypatch.setattr(youtube_service, "extract_playlist_info", fail)
        with pytest.raises(BadRequestError):
            PlaylistImportService(db).sync_playlist(
                playlist_id=playlist.id, user=test_user
            )


class TestSearchWildcardsAreLiteral:
    def test_playlist_name_search_escapes_wildcards(
        self, db: Session, test_user: UserModel
    ) -> None:
        db.add_all(
            [
                PlaylistModel(name="100% Hits", user_id=test_user.id),
                PlaylistModel(name="1000 Hits", user_id=test_user.id),
                PlaylistModel(name="snake_case", user_id=test_user.id),
                PlaylistModel(name="snakeXcase", user_id=test_user.id),
            ]
        )
        db.commit()

        service = PlaylistService(db)
        assert [p.name for p in service.get_all_playlists(test_user, search="%")] == [
            "100% Hits"
        ]
        assert [p.name for p in service.get_all_playlists(test_user, search="e_c")] == [
            "snake_case"
        ]

    def test_playlist_song_search_escapes_wildcards(
        self, db: Session, test_user: UserModel
    ) -> None:
        playlist = PlaylistModel(name="Songs", user_id=test_user.id)
        db.add(playlist)
        db.commit()
        for song_id, title in (("a", "50% Off"), ("b", "500 Miles")):
            PlaylistSongService(db).add_song_to_playlist(
                playlist_id_or_name=playlist.id,
                song=Song(id=song_id, title=title, uploader="X", thumbnail=""),
                user=test_user,
            )

        detail = PlaylistService(db).get_playlist_by_id(
            playlist.id, test_user, search_query="0%"
        )
        assert [s.title for s in detail.songs] == ["50% Off"]
        assert detail.total == 1

    def test_endpoint_search_escapes_wildcards(
        self, client, auth_headers, db: Session, test_user: UserModel
    ) -> None:
        db.add_all(
            [
                PlaylistModel(name="a_b", user_id=test_user.id),
                PlaylistModel(name="axb", user_id=test_user.id),
            ]
        )
        db.commit()
        response = client.get(f"{BASE}/", params={"q": "_"}, headers=auth_headers)
        assert response.status_code == 200
        assert [p["name"] for p in response.json()] == ["a_b"]


class TestPlaylistNameIsScopedToOwner:
    """Adding to a playlist *by name* must only ever match the caller's own."""

    def test_same_name_as_another_users_playlist_creates_own(
        self, db: Session, test_user: UserModel
    ) -> None:
        other = UserModel(
            id="other-user-id",
            email="other@example.com",
            username="other",
            display_name="Other",
            role="user",
            is_active=True,
        )
        db.add(other)
        db.add(PlaylistModel(name="Chill", user_id=other.id))
        db.commit()

        result = PlaylistSongService(db).add_song_to_playlist(
            playlist_id_or_name="Chill",
            song=Song(id="vid-1", title="T", uploader="U", thumbnail="t"),
            user=test_user,
        )

        mine = db.get(PlaylistModel, result.playlist_id)
        assert mine is not None
        assert mine.user_id == test_user.id
        others = db.query(PlaylistModel).filter(PlaylistModel.user_id == other.id)
        assert [len(p.songs) for p in others] == [0]

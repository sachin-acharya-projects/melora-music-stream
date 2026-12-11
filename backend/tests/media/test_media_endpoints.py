import os
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.features.media.downloads import prune_downloads
from app.integrations.youtube.ytdlp import YouTubeError, youtube_service

VIDEO_ID = "dQw4w9WgXcQ"


def test_stream_requires_auth(client: TestClient) -> None:
    assert client.get(f"/api/v1/stream/{VIDEO_ID}").status_code == 401


def test_download_requires_auth(client: TestClient) -> None:
    assert client.get(f"/api/v1/download/{VIDEO_ID}").status_code == 401


def test_stream_returns_info(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        youtube_service,
        "get_stream_info",
        lambda video_id: {"url": "https://a/b", "title": "T", "thumbnail": None},
    )
    response = client.get(f"/api/v1/stream/{VIDEO_ID}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == {"url": "https://a/b", "title": "T", "thumbnail": None}


def test_stream_rejects_non_video_ids(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.get(
        "/api/v1/stream/https:%2F%2Fevil.example%2Fx", headers=auth_headers
    )
    assert response.status_code in (400, 404)
    assert client.get("/api/v1/stream/abc", headers=auth_headers).status_code == 400


def test_stream_failure_does_not_leak_error_text(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    def boom(video_id: str) -> None:
        raise YouTubeError("secret internal path /var/x")  # noqa: TRY003

    monkeypatch.setattr(youtube_service, "get_stream_info", boom)
    response = client.get(f"/api/v1/stream/{VIDEO_ID}", headers=auth_headers)
    assert response.status_code == 502
    assert "secret" not in response.text


def test_download_quota(
    client: TestClient,
    auth_headers: dict[str, str],
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    target = tmp_path / f"{VIDEO_ID}.mp3"
    target.write_bytes(b"mp3")
    monkeypatch.setattr(settings, "DOWNLOADS_DIR", str(tmp_path))
    monkeypatch.setattr(settings, "DOWNLOADS_PER_USER_PER_HOUR", 2)
    monkeypatch.setattr(
        youtube_service,
        "download_song",
        lambda video_id: {"filename": str(target), "title": "A/B: song"},
    )
    first = client.get(f"/api/v1/download/{VIDEO_ID}", headers=auth_headers)
    assert first.status_code == 200
    assert first.content == b"mp3"
    assert "A_B_%20song.mp3" in first.headers["content-disposition"]
    assert (
        client.get(f"/api/v1/download/{VIDEO_ID}", headers=auth_headers).status_code
        == 200
    )
    assert (
        client.get(f"/api/v1/download/{VIDEO_ID}", headers=auth_headers).status_code
        == 429
    )


def test_prune_downloads_removes_old_and_excess(tmp_path: Path) -> None:
    now = time.time()
    for index in range(5):
        path = tmp_path / f"{index}.mp3"
        path.write_bytes(b"x")
        os.utime(path, (now - index * 10, now - index * 10))
    stale = tmp_path / "stale.mp3"
    stale.write_bytes(b"x")
    os.utime(stale, (now - 10_000, now - 10_000))

    removed = prune_downloads(tmp_path, max_files=3, max_age_seconds=1_000)

    assert removed == 3
    assert sorted(p.name for p in tmp_path.iterdir()) == ["0.mp3", "1.mp3", "2.mp3"]

import threading
import time
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app.integrations.thumbnails import (
    CACHE_CONTROL,
    ThumbnailService,
    is_allowed_thumbnail_url,
    thumbnail_service,
)

GOOGLE_URL = "https://yt3.googleusercontent.com/abc123=w120-h120-l90-rj"


@pytest.fixture(name="client")
def thumbnail_client(client: TestClient) -> TestClient:
    """Point the thumbnail service at a temp cache dir for each test."""
    return client


def _patch_cache_dir(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(thumbnail_service, "_cache_dir", tmp_path)


def test_allowed_hosts() -> None:
    assert is_allowed_thumbnail_url(GOOGLE_URL) is True
    assert is_allowed_thumbnail_url("http://yt3.googleusercontent.com/x") is False
    assert is_allowed_thumbnail_url("https://example.com/evil") is False
    assert is_allowed_thumbnail_url("not a url") is False
    assert is_allowed_thumbnail_url("") is False


def test_rejects_disallowed_host(client: TestClient) -> None:
    response = client.get("/api/v1/thumbnail", params={"url": "https://example.com/x"})
    assert response.status_code == 400


def test_fetch_on_miss(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _patch_cache_dir(monkeypatch, tmp_path)
    calls: list[str] = []

    def fake_fetch(url: str) -> tuple[str, bytes]:
        calls.append(url)
        return "image/webp", b"\x52\x49\x46\x46fakeimage"

    monkeypatch.setattr(thumbnail_service, "_fetch", fake_fetch)
    response = client.get("/api/v1/thumbnail", params={"url": GOOGLE_URL})
    assert response.status_code == 200
    assert response.headers["cache-control"] == CACHE_CONTROL
    assert response.content == b"\x52\x49\x46\x46fakeimage"
    assert calls == [GOOGLE_URL]


def test_serves_from_cache(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _patch_cache_dir(monkeypatch, tmp_path)
    calls: list[str] = []

    def fake_fetch(url: str) -> tuple[str, bytes]:
        calls.append(url)
        return "image/jpeg", b"\xff\xd8\xff\xe0cached-jpeg"

    monkeypatch.setattr(thumbnail_service, "_fetch", fake_fetch)

    first = client.get("/api/v1/thumbnail", params={"url": GOOGLE_URL})
    assert first.status_code == 200

    second = client.get("/api/v1/thumbnail", params={"url": GOOGLE_URL})
    assert second.status_code == 200
    assert second.content == b"\xff\xd8\xff\xe0cached-jpeg"
    assert calls == [GOOGLE_URL]


def test_single_flight_on_concurrent_requests(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _patch_cache_dir(monkeypatch, tmp_path)
    calls: list[str] = []
    lock = threading.Lock()

    def fake_fetch(url: str) -> tuple[str, bytes]:
        time.sleep(0.05)
        with lock:
            calls.append(url)
        return "image/png", b"\x89PNG\r\nfake"

    monkeypatch.setattr(thumbnail_service, "_fetch", fake_fetch)
    results: list[int] = []

    def hit() -> None:
        response = client.get("/api/v1/thumbnail", params={"url": GOOGLE_URL})
        results.append(response.status_code)

    threads = [threading.Thread(target=hit) for _ in range(8)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()

    assert results == [200] * 8
    assert len(calls) == 1


def test_upstream_failure_returns_502(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _patch_cache_dir(monkeypatch, tmp_path)

    def fake_fetch(url: str) -> tuple[str, bytes]:
        raise httpx.ConnectError("upstream 429")  # noqa: TRY003

    monkeypatch.setattr(thumbnail_service, "_fetch", fake_fetch)
    response = client.get("/api/v1/thumbnail", params={"url": GOOGLE_URL})
    assert response.status_code == 502


def test_negative_result_memoized(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _patch_cache_dir(monkeypatch, tmp_path)
    calls: list[str] = []

    def fake_fetch(url: str) -> tuple[str, bytes]:
        calls.append(url)
        raise httpx.ConnectError("upstream 429")  # noqa: TRY003

    monkeypatch.setattr(thumbnail_service, "_fetch", fake_fetch)
    for _ in range(3):
        assert (
            client.get("/api/v1/thumbnail", params={"url": GOOGLE_URL}).status_code
            == 502
        )
    assert len(calls) == 1


def test_service_custom_cache_dir(tmp_path: Path) -> None:
    custom = tmp_path / "custom"
    service = ThumbnailService(cache_dir=custom)
    # No directories are created on construction/import; the first store does.
    assert not custom.exists()
    path, _ = service._store("key", "image/png", b"png")
    assert path.parent == custom
    assert custom.is_dir()


def _redirecting_transport(location: str) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "yt3.googleusercontent.com":
            return httpx.Response(302, headers={"Location": location})
        return httpx.Response(
            200, content=b"img", headers={"content-type": "image/png"}
        )

    return httpx.MockTransport(handler)


def test_redirect_to_disallowed_host_is_rejected(tmp_path: Path) -> None:
    service = ThumbnailService(
        cache_dir=tmp_path,
        transport=_redirecting_transport("http://169.254.169.254/latest/meta-data"),
    )
    assert service.resolve(GOOGLE_URL) is None


def test_redirect_to_allowed_host_is_followed(tmp_path: Path) -> None:
    service = ThumbnailService(
        cache_dir=tmp_path,
        transport=_redirecting_transport("https://i.ytimg.com/vi/x/default.jpg"),
    )
    result = service.resolve(GOOGLE_URL)
    assert result is not None
    assert result[0].read_bytes() == b"img"

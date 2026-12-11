from typing import Any

import pytest
from sqlalchemy.orm import Session

from app.core.exceptions import DomainError
from app.features.artists.catalog import ArtistCatalogService
from app.features.artists.discography import ArtistDiscographyService
from app.features.artists.models import ArtistModel
from app.features.artists.schemas import YouTubeArtistImport
from app.features.artists.youtube_import import YouTubeArtistService
from app.features.songs.models import SongModel
from app.integrations.youtube.ytdlp import YouTubeError, youtube_service

CHANNEL_ONE = "UC" + "A" * 22
CHANNEL_TWO = "UC" + "B" * 22


def _channel(channel_id: str, name: str) -> dict[str, Any]:
    return {
        "channel_id": channel_id,
        "name": name,
        "thumbnail": f"http://example.com/{channel_id}.jpg",
        "subscribers": 1_000_000,
        "url": f"https://www.youtube.com/channel/{channel_id}",
    }


def _upload(video_id: str, title: str) -> dict[str, Any]:
    return {
        "id": video_id,
        "title": title,
        "uploader": "Daft Punk",
        "thumbnail": "http://example.com/thumb.jpg",
        "duration": 180,
    }


def test_is_unavailable_filters_unplayable_entries() -> None:
    assert youtube_service._is_unavailable({"availability": "private"})
    assert youtube_service._is_unavailable({"availability": "subscriber_only"})
    assert youtube_service._is_unavailable({"title": "Private video"})
    assert youtube_service._is_unavailable({"title": "[Deleted video]"})
    assert youtube_service._is_unavailable({"title": "Unavailable"})
    assert youtube_service._is_unavailable({"live_status": "is_upcoming"})
    assert youtube_service._is_unavailable({"live_status": "is_live"})
    assert not youtube_service._is_unavailable(
        {"title": "One More Time", "availability": "public"}
    )
    assert not youtube_service._is_unavailable(
        {"title": "Unlisted Music", "availability": "unlisted"}
    )


class _FakeYoutubeDL:
    def __init__(self, opts):
        self._opts = opts

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def extract_info(self, url, download=False):
        return {
            "channel": "Daft Punk",
            "entries": [
                {
                    "id": "ok-1",
                    "url": "https://youtu.be/ok-1",
                    "title": "One More Time",
                    "duration": 300,
                },
                {
                    "id": "priv-1",
                    "url": "https://youtu.be/priv-1",
                    "title": "Private video",
                    "duration": 120,
                    "availability": "private",
                },
                {
                    "id": "deleted-1",
                    "url": "https://youtu.be/deleted-1",
                    "title": "[Deleted video]",
                    "duration": 90,
                },
                {
                    "id": "live-1",
                    "url": "https://youtu.be/live-1",
                    "title": "Live concert",
                    "duration": 3600,
                    "live_status": "is_live",
                },
            ],
        }


def test_get_channel_uploads_filters_unavailable(monkeypatch) -> None:
    monkeypatch.setattr(
        "app.integrations.youtube.ytdlp.yt_dlp.YoutubeDL", _FakeYoutubeDL
    )
    songs = youtube_service.get_channel_uploads("UC" + "X" * 22, limit=50)
    assert [s["id"] for s in songs] == ["ok-1"]


def test_extract_playlist_info_filters_unavailable(monkeypatch) -> None:
    monkeypatch.setattr(
        "app.integrations.youtube.ytdlp.yt_dlp.YoutubeDL", _FakeYoutubeDL
    )
    songs = youtube_service.extract_playlist_info(
        "https://www.youtube.com/playlist?list=PLfake"
    )
    assert [s["id"] for s in songs] == ["ok-1"]


def test_extract_links_deduplicates_and_cleans() -> None:
    description = (
        "Official site: https://daftpunk.com. Follow us on Instagram "
        "https://instagram.com/daftpunk and Spotify https://daftpunk.com"
    )
    assert youtube_service._extract_links(description) == [
        "https://daftpunk.com",
        "https://instagram.com/daftpunk",
    ]


def test_channels_from_search_parses_channel_entries() -> None:
    entries = [
        {
            "id": CHANNEL_ONE,
            "channel_id": CHANNEL_ONE,
            "channel": "Daft Punk",
            "channel_follower_count": 7_500_000,
            "thumbnails": [{"url": "http://example.com/small.jpg"}],
        },
        {"id": "video-1", "title": "One More Time"},
        {
            "id": CHANNEL_TWO,
            "channel_id": CHANNEL_TWO,
            "uploader": "Fake Punk",
            "channel_follower_count": None,
        },
    ]

    channels = youtube_service._channels_from_search(entries, limit=6)

    assert [c["channel_id"] for c in channels] == [CHANNEL_ONE, CHANNEL_TWO]
    assert channels[0]["name"] == "Daft Punk"
    assert channels[0]["thumbnail"] == "http://example.com/small.jpg"
    assert channels[0]["subscribers"] == 7_500_000
    assert channels[0]["url"] == f"https://www.youtube.com/channel/{CHANNEL_ONE}"
    assert channels[1]["name"] == "Fake Punk"
    assert channels[1]["subscribers"] is None
    assert len(channels) == 2


def test_channels_from_search_respects_limit() -> None:
    entries = [{"channel_id": f"UC{i}", "channel": f"Artist {i}"} for i in range(10)]
    channels = youtube_service._channels_from_search(entries, limit=3)
    assert len(channels) == 3


def test_search_marks_existing_artist(db: Session, monkeypatch) -> None:
    ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )
    monkeypatch.setattr(
        youtube_service,
        "search_artists",
        lambda query, limit=6: [
            _channel(CHANNEL_ONE, "Daft Punk"),
            _channel(CHANNEL_TWO, "Fake Punk"),
        ],
    )

    result = YouTubeArtistService(db).search(query="daft punk", limit=6).model_dump()

    by_id = {item["channel_id"]: item for item in result["items"]}
    assert by_id[CHANNEL_ONE]["is_in_library"] is True
    assert by_id[CHANNEL_TWO]["is_in_library"] is False
    assert result["total"] == 2


def test_import_creates_artist_and_links_songs(db: Session, monkeypatch) -> None:
    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=10: [
            {
                "id": "song-1",
                "title": "One More Time",
                "uploader": "Daft Punk",
                "thumbnail": "http://example.com/thumb.jpg",
                "duration": 300,
            },
            {
                "id": "song-2",
                "title": "Around the World",
                "uploader": "Daft Punk",
                "thumbnail": "http://example.com/thumb.jpg",
                "duration": 240,
            },
        ],
    )
    monkeypatch.setattr(
        youtube_service,
        "get_channel_metadata",
        lambda channel_id: {
            "name": "Daft Punk",
            "thumbnail": "http://example.com/avatar.jpg",
            "description": "French electronic music duo",
            "subscribers": 7_500_000,
            "view_count": 5_000_000_000,
            "video_count": 120,
            "country": "FR",
            "is_verified": True,
            "handle": "@daftpunk",
            "channel_url": "https://www.youtube.com/@daftpunk",
            "links": ["https://daftpunk.com", "https://instagram.com/daftpunk"],
        },
    )

    result = YouTubeArtistService(db).import_artist(
        YouTubeArtistImport(
            channel_id=CHANNEL_ONE,
            name="Daft Punk",
            thumbnail="http://avatar",
        ),
    )

    artist = db.query(ArtistModel).filter(ArtistModel.slug == result.slug).one()
    assert artist is not None
    assert artist.external_ids.get("youtube_channel_id") == CHANNEL_ONE
    assert artist.thumbnail_url == "http://example.com/avatar.jpg"
    assert artist.bio == "French electronic music duo"
    assert artist.follower_count == 0
    assert artist.channel_metadata is not None
    assert artist.channel_metadata["subscribers"] == 7_500_000
    assert artist.channel_metadata["view_count"] == 5_000_000_000
    assert artist.channel_metadata["handle"] == "@daftpunk"
    assert artist.channel_metadata["links"] == [
        "https://daftpunk.com",
        "https://instagram.com/daftpunk",
    ]
    assert {s.id for s in artist.songs} == {"song-1", "song-2"}


def test_import_falls_back_to_provided_thumbnail(db: Session, monkeypatch) -> None:
    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=10: [],
    )
    monkeypatch.setattr(
        youtube_service,
        "get_channel_metadata",
        lambda channel_id: {
            "name": "Daft Punk",
            "thumbnail": "",
            "description": "",
            "subscribers": None,
        },
    )

    result = YouTubeArtistService(db).import_artist(
        YouTubeArtistImport(
            channel_id=CHANNEL_ONE,
            name="Daft Punk",
            thumbnail="http://avatar",
        ),
    )

    artist = db.query(ArtistModel).filter(ArtistModel.slug == result.slug).one()
    assert artist is not None
    assert artist.thumbnail_url == "http://avatar"
    assert artist.bio is None


def test_import_keeps_existing_bio_and_followers(db: Session, monkeypatch) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )
    artist.bio = "Existing bio"
    artist.follower_count = 99
    db.commit()

    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=10: [],
    )
    monkeypatch.setattr(
        youtube_service,
        "get_channel_metadata",
        lambda channel_id: {
            "name": "Daft Punk",
            "thumbnail": "http://example.com/avatar.jpg",
            "description": "Fresh description",
            "subscribers": 7_500_000,
        },
    )

    result = YouTubeArtistService(db).import_artist(
        YouTubeArtistImport(
            channel_id=CHANNEL_ONE,
            name="Daft Punk",
            thumbnail="http://avatar",
        ),
    )

    artist = db.query(ArtistModel).filter(ArtistModel.slug == result.slug).one()
    assert artist is not None
    assert artist.thumbnail_url == "http://example.com/avatar.jpg"
    assert artist.bio == "Existing bio"
    assert artist.follower_count == 99


def test_import_is_idempotent(db: Session, monkeypatch) -> None:
    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=10: [
            {
                "id": "song-1",
                "title": "One More Time",
                "uploader": "Daft Punk",
                "thumbnail": "http://example.com/thumb.jpg",
                "duration": 300,
            }
        ],
    )
    monkeypatch.setattr(
        youtube_service,
        "get_channel_metadata",
        lambda channel_id: {
            "name": "Daft Punk",
            "thumbnail": "http://example.com/avatar.jpg",
            "description": "",
            "subscribers": None,
        },
    )
    data = YouTubeArtistImport(
        channel_id=CHANNEL_ONE, name="Daft Punk", thumbnail="http://avatar"
    )

    first = YouTubeArtistService(db).import_artist(data)
    second = YouTubeArtistService(db).import_artist(data)

    assert first.slug == second.slug
    artist = db.query(ArtistModel).filter(ArtistModel.slug == first.slug).first()
    assert artist is not None
    assert len(artist.songs) == 1


def test_import_rejects_invalid_channel_id(db: Session) -> None:
    data = YouTubeArtistImport(channel_id="not a channel", name="X", thumbnail=None)
    with pytest.raises(DomainError) as exc:
        YouTubeArtistService(db).import_artist(data)
    assert exc.value.status_code == 400


def test_youtube_search_endpoint(
    client, db: Session, admin_headers: dict[str, str], monkeypatch
) -> None:
    ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )
    monkeypatch.setattr(
        youtube_service,
        "search_artists",
        lambda query, limit=6: [_channel(CHANNEL_ONE, "Daft Punk")],
    )

    response = client.get(
        "/api/v1/artists/youtube/search?q=daft+punk", headers=admin_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["channel_id"] == CHANNEL_ONE
    assert data["items"][0]["is_in_library"] is True


def test_youtube_search_for_any_authenticated_user(
    client, auth_headers: dict[str, str], monkeypatch
) -> None:
    monkeypatch.setattr(
        youtube_service,
        "search_artists",
        lambda query, limit=6: [_channel(CHANNEL_ONE, "Daft Punk")],
    )

    response = client.get(
        "/api/v1/artists/youtube/search?q=daft+punk", headers=auth_headers
    )
    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_youtube_search_requires_authentication(client) -> None:
    response = client.get("/api/v1/artists/youtube/search?q=daft+punk")
    assert response.status_code == 401


def test_youtube_import_endpoint(
    client, db: Session, admin_headers: dict[str, str], monkeypatch
) -> None:
    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=20: [],
    )

    response = client.post(
        "/api/v1/artists/youtube/import",
        headers=admin_headers,
        json={"channel_id": CHANNEL_ONE, "name": "Daft Punk", "thumbnail": None},
    )
    assert response.status_code == 200
    assert response.json()["slug"] == "daft-punk"
    artist = db.query(ArtistModel).filter(ArtistModel.slug == "daft-punk").first()
    assert artist is not None


def test_youtube_import_for_any_authenticated_user(
    client, db: Session, auth_headers: dict[str, str], monkeypatch
) -> None:
    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=20: [],
    )

    response = client.post(
        "/api/v1/artists/youtube/import",
        headers=auth_headers,
        json={"channel_id": CHANNEL_ONE, "name": "Daft Punk", "thumbnail": None},
    )
    assert response.status_code == 200
    assert response.json()["slug"] == "daft-punk"


def test_youtube_import_requires_authentication(client, db: Session) -> None:
    response = client.post(
        "/api/v1/artists/youtube/import",
        json={"channel_id": CHANNEL_ONE, "name": "Daft Punk", "thumbnail": None},
    )
    assert response.status_code == 401


def test_get_artist_songs_merges_channel_uploads_and_library(
    db: Session, monkeypatch
) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )
    existing = SongModel(
        id="lib-song",
        title="Homework Track",
        uploader="Daft Punk",
        thumbnail="",
        duration=200,
    )
    db.add(existing)
    db.commit()
    artist.songs.append(existing)
    db.commit()

    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=50: [
            _upload("upload-1", "One More Time"),
            _upload("lib-song", "Homework Track"),
        ],
    )

    songs = [
        s.model_dump()
        for s in ArtistDiscographyService(db).get_artist_songs(artist.slug)
    ]

    ids = [s["id"] for s in songs]
    assert ids == ["upload-1", "lib-song"]
    assert songs[0]["created_at"] is None


def test_get_artist_songs_falls_back_to_library_on_failure(
    db: Session, monkeypatch
) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )
    existing = SongModel(
        id="lib-song",
        title="Homework Track",
        uploader="Daft Punk",
        thumbnail="",
        duration=200,
    )
    db.add(existing)
    db.commit()
    artist.songs.append(existing)
    db.commit()

    def boom(*args, **kwargs):
        raise YouTubeError("offline")

    monkeypatch.setattr(youtube_service, "get_channel_uploads", boom)

    songs = [
        s.model_dump()
        for s in ArtistDiscographyService(db).get_artist_songs(artist.slug)
    ]
    assert [s["id"] for s in songs] == ["lib-song"]


def test_get_artist_albums_uses_channel_playlists(db: Session, monkeypatch) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )
    monkeypatch.setattr(
        youtube_service,
        "get_channel_playlists",
        lambda channel_id, limit=12: [
            {"id": "PLone", "name": "Discovery", "url": "http://pl/one"},
            {"id": "PLtwo", "name": "Homework", "url": "http://pl/two"},
        ],
    )
    monkeypatch.setattr(
        youtube_service,
        "get_playlist_songs",
        lambda playlist_id, limit=30: [_upload(f"pl-{playlist_id}-1", "Track")],
    )
    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=50: [
            _upload("pl-PLone-1", "Track"),
            _upload("single-1", "Loose Track"),
        ],
    )

    result = ArtistDiscographyService(db).get_artist_albums(artist.slug).model_dump()

    albums = {a["name"]: a for a in result["albums"]}
    assert set(albums) == {"Discovery", "Homework", "Singles"}
    assert [s["id"] for s in albums["Discovery"]["songs"]] == ["pl-PLone-1"]
    assert albums["Discovery"]["cover_image_url"] == "http://example.com/thumb.jpg"
    # "single-1" is not in any playlist, so it lands in Singles
    assert [s["id"] for s in albums["Singles"]["songs"]] == ["single-1"]


def test_get_artist_songs_filters_stale_tab_nav_rows(db: Session, monkeypatch) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Adele", youtube_channel_id=CHANNEL_ONE
    )
    tab_row = SongModel(
        id=CHANNEL_ONE,
        title="Adele - Videos",
        uploader="Adele",
        thumbnail="",
        duration=None,
    )
    db.add(tab_row)
    db.commit()
    artist.songs.append(tab_row)
    db.commit()

    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=50: [_upload("video-1", "Hello")],
    )

    songs = [
        s.model_dump()
        for s in ArtistDiscographyService(db).get_artist_songs(artist.slug)
    ]
    assert [s["id"] for s in songs] == ["video-1"]


def test_get_artist_albums_plain_artist_groups_singles(db: Session) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist("Radiohead")
    song = SongModel(
        id="vid-1",
        title="Creep",
        uploader="Radiohead",
        thumbnail="",
        duration=240,
    )
    db.add(song)
    db.commit()
    artist.songs.append(song)
    db.commit()

    result = ArtistDiscographyService(db).get_artist_albums(artist.slug).model_dump()

    assert len(result["albums"]) == 1
    assert result["albums"][0]["name"] == "Singles"
    assert [s["id"] for s in result["albums"][0]["songs"]] == ["vid-1"]


def test_get_artist_songs_caches_channel_uploads(db: Session, monkeypatch) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )

    calls: list[str] = []

    def fake_uploads(channel_id: str, limit: int = 50) -> list[dict[str, Any]]:
        calls.append(channel_id)
        return [_upload("upload-1", "One More Time")]

    monkeypatch.setattr(youtube_service, "get_channel_uploads", fake_uploads)

    first = [
        s.model_dump()
        for s in ArtistDiscographyService(db).get_artist_songs(artist.slug)
    ]
    second = [
        s.model_dump()
        for s in ArtistDiscographyService(db).get_artist_songs(artist.slug)
    ]

    assert [s["id"] for s in first] == ["upload-1"]
    assert first == second
    assert calls == [CHANNEL_ONE]

    artist = db.query(ArtistModel).filter(ArtistModel.id == artist.id).one()
    assert "uploads_cache" in (artist.channel_metadata or {})


def test_get_artist_songs_refetches_after_cache_expiry(
    db: Session, monkeypatch
) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )

    def make_upload(video_id: str) -> dict[str, Any]:
        return _upload(video_id, f"Track {video_id}")

    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=50: [make_upload("upload-1")],
    )

    [s.model_dump() for s in ArtistDiscographyService(db).get_artist_songs(artist.slug)]

    artist = db.query(ArtistModel).filter(ArtistModel.id == artist.id).one()
    artist.channel_metadata = {
        **(artist.channel_metadata or {}),
        "uploads_cache": {"fetched_at": 0, "items": [make_upload("upload-1")]},
    }
    db.commit()

    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=50: [make_upload("upload-2")],
    )

    songs = [
        s.model_dump()
        for s in ArtistDiscographyService(db).get_artist_songs(artist.slug)
    ]

    assert [s["id"] for s in songs] == ["upload-2"]


def test_get_artist_albums_caches_channel_layout(db: Session, monkeypatch) -> None:
    artist = ArtistCatalogService(db).get_or_create_artist(
        "Daft Punk", youtube_channel_id=CHANNEL_ONE
    )

    playlist_calls: list[str] = []

    def fake_playlists(channel_id: str, limit: int = 12) -> list[dict[str, Any]]:
        playlist_calls.append(channel_id)
        return [{"id": "PLone", "name": "Discovery", "url": "http://pl/one"}]

    monkeypatch.setattr(youtube_service, "get_channel_playlists", fake_playlists)
    monkeypatch.setattr(
        youtube_service,
        "get_playlist_songs",
        lambda playlist_id, limit=30: [_upload(f"pl-{playlist_id}-1", "Track")],
    )
    monkeypatch.setattr(
        youtube_service,
        "get_channel_uploads",
        lambda channel_id, limit=50: [],
    )

    first = ArtistDiscographyService(db).get_artist_albums(artist.slug).model_dump()
    second = ArtistDiscographyService(db).get_artist_albums(artist.slug).model_dump()

    assert [a["name"] for a in first["albums"]] == ["Discovery"]
    assert first == second
    assert playlist_calls == [CHANNEL_ONE]

    artist = db.query(ArtistModel).filter(ArtistModel.id == artist.id).one()
    assert "albums_cache" in (artist.channel_metadata or {})

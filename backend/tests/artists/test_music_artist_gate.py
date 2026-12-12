"""Plain and podcast YouTube channels are kept out of the artist catalog."""

from typing import Any

import pytest
from sqlalchemy.orm import Session

from app.core.messages import Messages
from app.features.admin.artist_import import BatchArtistImporter
from app.features.artists.channel_audit import audit_non_artist_channels
from app.features.artists.models import ArtistModel
from app.features.artists.schemas import YouTubeArtistImport
from app.features.artists.youtube_import import (
    NotAMusicArtistError,
    YouTubeArtistService,
)
from app.features.releases.service import ReleaseService
from app.integrations.youtube.ytdlp import youtube_service
from app.integrations.ytmusic.client import ytmusic_service

ARTIST_CHANNEL = "UC" + "A" * 22
PLAIN_CHANNEL = "UC" + "P" * 22


@pytest.fixture
def ytmusic(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    """Stub YouTube Music: which channels are artist pages, which names exist."""
    state: dict[str, Any] = {
        "artist_pages": {ARTIST_CHANNEL},
        "artist_names": {},  # name -> browseId
        "down": False,
    }

    def is_artist_page(channel_id: str) -> bool | None:
        if state["down"]:
            return None
        return channel_id in state["artist_pages"]

    def search_raw(query: str, **_kwargs: object) -> list[dict[str, Any]]:
        browse_id = state["artist_names"].get(query)
        return [{"artist": query, "browseId": browse_id}] if browse_id else []

    monkeypatch.setattr(ytmusic_service, "is_artist_page", is_artist_page)
    monkeypatch.setattr(ytmusic_service, "search_raw", search_raw)
    monkeypatch.setattr(youtube_service, "get_channel_metadata", lambda _cid: {})
    monkeypatch.setattr(
        youtube_service, "get_channel_uploads", lambda _cid, limit=10: []
    )
    return state


def _import(db: Session, channel_id: str, name: str) -> str:
    return (
        YouTubeArtistService(db)
        .import_artist(YouTubeArtistImport(channel_id=channel_id, name=name))
        .slug
    )


class TestImportGate:
    def test_plain_or_podcast_channel_is_rejected_and_nothing_stored(
        self, db: Session, ytmusic: dict[str, Any]
    ) -> None:
        with pytest.raises(NotAMusicArtistError):
            _import(db, PLAIN_CHANNEL, "Some Podcast")
        assert db.query(ArtistModel).count() == 0

    def test_artist_page_channel_is_imported(
        self, db: Session, ytmusic: dict[str, Any]
    ) -> None:
        assert _import(db, ARTIST_CHANNEL, "Real Artist")

    def test_personal_channel_of_a_real_artist_is_imported(
        self, db: Session, ytmusic: dict[str, Any]
    ) -> None:
        ytmusic["artist_names"]["Real Artist"] = "UCmusicartist"
        assert _import(db, PLAIN_CHANNEL, "Real Artist")

    def test_youtube_music_outage_does_not_block_imports(
        self, db: Session, ytmusic: dict[str, Any]
    ) -> None:
        ytmusic["down"] = True
        assert _import(db, PLAIN_CHANNEL, "Some Podcast")

    def test_batch_import_reports_the_reason(
        self,
        db: Session,
        ytmusic: dict[str, Any],
        monkeypatch: pytest.MonkeyPatch,
    ) -> None:
        monkeypatch.setattr(
            youtube_service,
            "get_channel_metadata",
            lambda _cid: {"name": "Some Podcast"},
        )
        service = BatchArtistImporter(session_factory=lambda: db)
        item = service.import_one(PLAIN_CHANNEL, thumbnail=None)
        assert item.status == "failed"
        assert item.message == Messages.NOT_A_MUSIC_ARTIST


class TestReleaseRefreshUsesYTMusicArtistId:
    def test_prefers_ytmusic_artist_id_over_youtube_channel(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        artist = ArtistModel(
            name="Real Artist",
            slug="real-artist",
            external_ids={
                "youtube_channel_id": PLAIN_CHANNEL,
                "ytmusic_artist_id": "UCmusicartist",
            },
        )
        db.add(artist)
        db.commit()
        asked: list[str] = []

        def artist_albums(channel_id: str, limit: int = 12) -> list[dict[str, Any]]:
            asked.append(channel_id)
            return []

        monkeypatch.setattr(ytmusic_service, "artist_albums", artist_albums)
        ReleaseService(db).refresh_artist(artist)
        assert asked == ["UCmusicartist"]


class TestChannelAudit:
    def _add(self, db: Session, slug: str, channel_id: str) -> ArtistModel:
        artist = ArtistModel(
            name=slug.title(),
            slug=slug,
            external_ids={"youtube_channel_id": channel_id},
        )
        db.add(artist)
        db.commit()
        return artist

    def test_dry_run_reports_without_changing(
        self, db: Session, ytmusic: dict[str, Any]
    ) -> None:
        podcast = self._add(db, "podcast", PLAIN_CHANNEL)
        self._add(db, "artist", ARTIST_CHANNEL)

        report = audit_non_artist_channels(db)

        assert [slug for slug, _, _ in report.non_artists] == ["podcast"]
        db.refresh(podcast)
        assert podcast.is_published is True

    def test_apply_unpublishes_and_links_name_matches(
        self, db: Session, ytmusic: dict[str, Any]
    ) -> None:
        podcast = self._add(db, "podcast", PLAIN_CHANNEL)
        personal = self._add(db, "real", "UC" + "R" * 22)
        ytmusic["artist_names"]["Real"] = "UCmusicartist"

        report = audit_non_artist_channels(db, apply=True)

        assert report.unpublished == 1
        assert report.linked == ["real"]
        db.refresh(podcast)
        db.refresh(personal)
        assert podcast.is_published is False
        assert personal.is_published is True
        assert personal.external_ids["ytmusic_artist_id"] == "UCmusicartist"

    def test_outage_skips_instead_of_unpublishing(
        self, db: Session, ytmusic: dict[str, Any]
    ) -> None:
        podcast = self._add(db, "podcast", PLAIN_CHANNEL)
        ytmusic["down"] = True

        report = audit_non_artist_channels(db, apply=True)

        assert report.unknown == ["podcast"]
        db.refresh(podcast)
        assert podcast.is_published is True

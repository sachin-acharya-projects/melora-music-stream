"""Recording and release enrichment queues (MusicBrainz is faked)."""

from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.features.artists.models import ArtistModel
from app.features.recordings.models import (
    RecordingEnrichmentJobModel,
    RecordingIdentityModel,
    RecordingModel,
)
from app.features.recordings.queue import recording_enrichment_queue
from app.features.releases.models import (
    ReleaseEnrichmentJobModel,
    ReleaseIdentityModel,
    ReleaseModel,
    ReleaseTrackModel,
)
from app.features.releases.queue import release_enrichment_queue
from app.features.songs.models import SongModel
from app.integrations.musicbrainz.client import MusicBrainzError, musicbrainz_client
from app.workers import recording_enrichment

RECORDING_HIT = {
    "id": "mb-rec-1",
    "score": 100,
    "title": "Creep",
    "length": 238000,
    "artist-credit": [{"name": "Radiohead"}],
}


def _artist(db: Session, name: str = "Radiohead") -> ArtistModel:
    artist = ArtistModel(name=name, slug=name.lower())
    db.add(artist)
    db.commit()
    return artist


def _song(db: Session, song_id: str = "vid1", title: str = "Creep") -> SongModel:
    song = SongModel(id=song_id, title=title, uploader="Radiohead", duration=238)
    song.artists = (
        [_artist(db)]
        if not db.query(ArtistModel).first()
        else [db.query(ArtistModel).first()]
    )
    db.add(song)
    db.commit()
    return song


def _fake_recordings(
    monkeypatch: pytest.MonkeyPatch, results: list[dict[str, Any]]
) -> None:
    monkeypatch.setattr(
        musicbrainz_client, "search_recordings", lambda query, limit=10: results
    )
    monkeypatch.setattr(
        musicbrainz_client,
        "recording",
        lambda mbid: {"id": mbid, "title": "Creep", "isrcs": ["GBAYE9200070"]},
    )


def _job(db: Session, model: type, **values: Any) -> Any:
    job = model(status="pending", attempts=0, available_at=datetime.now(UTC), **values)
    db.add(job)
    db.commit()
    return job


class TestRecordingQueue:
    def test_match_completes_job_and_attaches_identities(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        song = _song(db)
        _fake_recordings(monkeypatch, [RECORDING_HIT])

        assert recording_enrichment_queue.enqueue_candidates(db) == 1
        assert recording_enrichment_queue.process_one(db) is True

        job = db.query(RecordingEnrichmentJobModel).one()
        assert job.status == "completed"
        db.refresh(song)
        identities = {
            (i.provider, i.external_id) for i in db.query(RecordingIdentityModel)
        }
        assert ("musicbrainz", "mb-rec-1") in identities
        assert ("isrc", "GBAYE9200070") in identities
        assert recording_enrichment_queue.process_one(db) is False

    def test_no_match_is_rechecked_later(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        _song(db)
        _fake_recordings(monkeypatch, [])
        recording_enrichment_queue.enqueue_candidates(db)
        recording_enrichment_queue.process_one(db)

        job = db.query(RecordingEnrichmentJobModel).one()
        assert job.status == "pending"
        assert job.last_error == "No unambiguous MusicBrainz match"
        assert job.available_at > datetime.now(UTC) + timedelta(days=29)
        assert job.available_at.tzinfo is not None

    def test_identity_conflict_is_recorded_as_conflict(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        song = _song(db)
        recording = RecordingModel(title="Creep")
        db.add(recording)
        db.flush()
        song.recording_id = recording.id
        db.add(
            RecordingIdentityModel(
                recording_id=recording.id,
                provider="musicbrainz",
                identity_type="recording_id",
                external_id="some-other-mbid",
            )
        )
        db.commit()
        _job(db, RecordingEnrichmentJobModel, song_id=song.id)
        # Not short-circuited: force the lookup by matching a different id.
        monkeypatch.setattr(
            "app.features.recordings.repository.RecordingRepository.musicbrainz_id_of",
            lambda self, recording_id: "some-other-mbid",
        )
        monkeypatch.setattr(
            "app.features.recordings.service.RecordingService.enrich_song_from_musicbrainz",
            _conflicting_enrich,
        )
        recording_enrichment_queue.process_one(db)

        job = db.query(RecordingEnrichmentJobModel).one()
        assert job.status == "conflict"
        assert job.last_error

    def test_provider_failure_retries_then_fails(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        song = _song(db)

        def down(query: str, limit: int = 10) -> list[dict[str, Any]]:
            raise MusicBrainzError("down")

        monkeypatch.setattr(musicbrainz_client, "search_recordings", down)
        monkeypatch.setattr(settings, "RECORDING_ENRICHMENT_MAX_ATTEMPTS", 2)
        job = _job(db, RecordingEnrichmentJobModel, song_id=song.id)

        recording_enrichment_queue.process_one(db)
        db.refresh(job)
        assert (job.status, job.attempts) == ("pending", 1)
        assert job.available_at > datetime.now(UTC)

        job.available_at = datetime.now(UTC) - timedelta(seconds=1)
        db.commit()
        recording_enrichment_queue.process_one(db)
        db.refresh(job)
        assert (job.status, job.attempts) == ("failed", 2)

    def test_worker_cycle_processes_a_batch(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        for index in range(3):
            _song(db, song_id=f"vid{index}", title="Creep")
        _fake_recordings(monkeypatch, [])
        factory = sessionmaker(bind=db.get_bind())

        more = recording_enrichment.run_once(session_factory=factory)

        assert more is False
        statuses = [job.status for job in db.query(RecordingEnrichmentJobModel)]
        assert len(statuses) == 3
        assert all(job.attempts == 1 for job in db.query(RecordingEnrichmentJobModel))


def _conflicting_enrich(self: Any, song: Any, **_: Any) -> Any:
    from app.features.recordings.service import (  # noqa: PLC0415
        EnrichmentOutcome,
        MatchStatus,
    )

    return EnrichmentOutcome(MatchStatus.CONFLICT, detail="conflict")


RELEASE_HIT = {
    "id": "mb-rel-1",
    "score": 100,
    "title": "OK Computer",
    "artist-credit": [{"name": "Radiohead"}],
}
RELEASE_DETAIL = {
    "id": "mb-rel-1",
    "release-group": {"id": "mb-rg-1"},
    "media": [
        {
            "position": 1,
            "tracks": [
                {
                    "id": "t1",
                    "title": "Airbag",
                    "position": 1,
                    "length": 284000,
                    "recording": {"id": "mb-rec-a"},
                },
                {
                    "id": "t2",
                    "title": "Paranoid Android",
                    "position": 2,
                    "recording": {"id": "mb-rec-b", "length": 383000},
                },
            ],
        }
    ],
}


def _release(
    db: Session, artist: ArtistModel, title: str = "OK Computer", **kw: Any
) -> ReleaseModel:
    release = ReleaseModel(
        artist_id=artist.id, title=title, browse_id=kw.pop("browse_id", title), **kw
    )
    db.add(release)
    db.commit()
    return release


def _fake_releases(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(
        musicbrainz_client, "search_releases", lambda query, limit=10: [RELEASE_HIT]
    )
    monkeypatch.setattr(musicbrainz_client, "release", lambda mbid: RELEASE_DETAIL)


class TestReleaseQueue:
    def test_match_syncs_tracklist(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        release = _release(db, _artist(db))
        _fake_releases(monkeypatch)
        release_enrichment_queue.enqueue_candidates(db)
        release_enrichment_queue.process_one(db)

        job = db.query(ReleaseEnrichmentJobModel).one()
        assert job.status == "completed"
        tracks = (
            db.query(ReleaseTrackModel)
            .filter(ReleaseTrackModel.release_id == release.id)
            .order_by(ReleaseTrackModel.position)
            .all()
        )
        assert [(t.title, t.duration) for t in tracks] == [
            ("Airbag", 284),
            ("Paranoid Android", 383),
        ]

    def test_identity_conflict_skips_track_replacement(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        artist = _artist(db)
        owner = _release(db, artist, browse_id="owner")
        other = _release(db, artist, browse_id="other")
        db.add(
            ReleaseIdentityModel(
                release_id=owner.id,
                provider="musicbrainz",
                identity_type="release_id",
                external_id="mb-rel-1",
            )
        )
        db.add(ReleaseTrackModel(release_id=other.id, title="Keep me", position=1))
        db.commit()
        _fake_releases(monkeypatch)
        _job(db, ReleaseEnrichmentJobModel, release_id=other.id)

        release_enrichment_queue.process_one(db)

        job = db.query(ReleaseEnrichmentJobModel).one()
        assert job.status == "conflict"
        titles = [
            t.title
            for t in db.query(ReleaseTrackModel).filter(
                ReleaseTrackModel.release_id == other.id
            )
        ]
        assert titles == ["Keep me"]

    def test_resolved_releases_do_not_starve_older_ones(self, db: Session) -> None:
        artist = _artist(db)
        pending = _release(db, artist, title="Old", browse_id="old")
        pending.updated_at = datetime(2020, 1, 1)
        for index in range(3):
            resolved = _release(db, artist, title=f"New {index}", browse_id=f"n{index}")
            db.add(
                ReleaseIdentityModel(
                    release_id=resolved.id,
                    provider="musicbrainz",
                    identity_type="release_id",
                    external_id=f"mb-{index}",
                )
            )
            db.add(ReleaseTrackModel(release_id=resolved.id, title="T", position=1))
        db.commit()

        assert release_enrichment_queue.enqueue_candidates(db, limit=1) == 1
        job = db.query(ReleaseEnrichmentJobModel).one()
        assert job.release_id == pending.id

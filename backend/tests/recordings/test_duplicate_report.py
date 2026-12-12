import json
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from app.features.artists.models import ArtistModel
from app.features.recordings.duplicate_report import build_report
from app.features.recordings.models import RecordingIdentityModel, RecordingModel
from app.features.releases.models import ReleaseModel, ReleaseTrackModel
from app.features.songs.models import SongModel
from app.scripts.recording_duplicate_report import main


def _recording(
    db: Session, title: str, *, duration: int | None = 200, artist: ArtistModel | None
) -> RecordingModel:
    recording = RecordingModel(title=title, duration=duration)
    db.add(recording)
    db.flush()
    if artist is not None:
        song = SongModel(id=f"song-{recording.id}", title=title, duration=duration)
        song.recording_id = recording.id
        song.artists = [artist]
        db.add(song)
    return recording


def _pairs(report: dict[str, Any], kind: str) -> list[set[str]]:
    return [
        {r["recording_id"] for r in pair["recordings"]}
        for pair in report["candidate_pairs"]
        if pair["candidate_type"] == kind
    ]


def test_title_artist_duration_candidates(db: Session) -> None:
    radiohead = ArtistModel(name="Radiohead", slug="radiohead")
    db.add(radiohead)
    a = _recording(db, "Creep", duration=238, artist=radiohead)
    b = _recording(db, "Creep!", duration=240, artist=radiohead)  # same, 2s apart
    c = _recording(db, "Creep", duration=300, artist=radiohead)  # >5s: not a dup
    db.commit()

    pairs = _pairs(build_report(db), "normalized_title_artist_duration")

    assert {a.id, b.id} in pairs
    assert {a.id, c.id} not in pairs
    assert {b.id, c.id} not in pairs


def test_non_latin_titles_do_not_collide(db: Session) -> None:
    artist = ArtistModel(name="नेपथ्य", slug="nepathya")
    db.add(artist)
    _recording(db, "रेशम", artist=artist)
    _recording(db, "छेक्यो छेक्यो", artist=artist)
    db.commit()

    # The old ASCII-only normalizer turned both titles into "".
    assert _pairs(build_report(db), "normalized_title_artist_duration") == []


def test_release_track_conflicting_with_identity_is_flagged(db: Session) -> None:
    owner = _recording(db, "Song A", artist=None)
    other = _recording(db, "Song B", artist=None)
    db.add(
        RecordingIdentityModel(
            recording_id=owner.id,
            provider="musicbrainz",
            identity_type="recording_id",
            external_id="mbid-1",
        )
    )
    artist = ArtistModel(name="X", slug="x")
    db.add(artist)
    db.flush()
    release = ReleaseModel(artist_id=artist.id, title="Album")
    db.add(release)
    db.flush()
    db.add(
        ReleaseTrackModel(
            release_id=release.id,
            recording_id=other.id,
            title="Song B",
            position=1,
            musicbrainz_recording_id="mbid-1",
        )
    )
    db.commit()

    # The original report bucketed track MBIDs under "recording" and the
    # identities under "recording_id", so this conflict was never reported.
    assert {owner.id, other.id} in _pairs(build_report(db), "shared_external_identity")


def test_orphans_and_provisional(db: Session) -> None:
    orphan = _recording(db, "Lonely", artist=None)
    provisional = RecordingModel(
        title="Maybe", recording_metadata={"identity_status": "provisional"}
    )
    db.add(provisional)
    db.commit()

    report = build_report(db)

    assert orphan.id in {r["recording_id"] for r in report["orphan_recordings"]}
    assert [r["recording_id"] for r in report["provisional_recordings"]] == [
        provisional.id
    ]


def test_cli_writes_report_file(db: Session, tmp_path: Path, monkeypatch: Any) -> None:
    monkeypatch.setattr(
        "app.scripts.recording_duplicate_report.SessionLocal", lambda: db
    )
    out = tmp_path / "nested" / "report.json"
    main(["--output", str(out)])
    assert json.loads(out.read_text())["report_type"] == (
        "read_only_recording_duplicate_candidates"
    )

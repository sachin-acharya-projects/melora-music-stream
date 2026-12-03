"""Regression tests for canonical recording identity and source reconciliation."""

import pytest
from sqlalchemy.orm import Session

from app.db.models.artist import ArtistModel
from app.db.models.recording import RecordingModel
from app.db.models.recording_identity import RecordingIdentityModel
from app.db.models.release import ReleaseModel
from app.db.models.release_track import ReleaseTrackModel
from app.db.models.song import SongModel
from app.services import recordings as recordings_module
from app.services.recordings import (
    RecordingIdentityConflict,
    RecordingService,
)

MUSICBRAINZ_RECORDING_ID = "11111111-1111-4111-8111-111111111111"


def _song(
    db: Session,
    *,
    video_id: str,
    title: str = "Creep",
    artist_name: str = "Radiohead",
) -> SongModel:
    artist = (
        db.query(ArtistModel)
        .filter(ArtistModel.name == artist_name)
        .one_or_none()
    )
    if artist is None:
        artist = ArtistModel(name=artist_name, slug=artist_name.lower().replace(" ", "-"))
        db.add(artist)
        db.flush()

    song = SongModel(
        id=video_id,
        title=title,
        duration=240,
        artists=[artist],
    )
    db.add(song)
    db.flush()
    return song


def _musicbrainz_recording() -> dict:
    return {
        "id": MUSICBRAINZ_RECORDING_ID,
        "title": "Creep",
        "score": 100,
        "length": 240000,
        "artist-credit": [
            {"name": "Radiohead", "artist": {"name": "Radiohead"}}
        ],
    }


def _stub_musicbrainz(monkeypatch: pytest.MonkeyPatch, recordings: list[dict]) -> None:
    def fake_get(url: str, params: dict[str, str]) -> dict:
        if url.endswith("/recording"):
            return {"recordings": recordings}
        return {"title": "Creep", "length": 240000, "isrcs": []}

    monkeypatch.setattr(recordings_module, "_musicbrainz_get", fake_get)


def test_add_identity_normalizes_and_is_idempotent(db: Session) -> None:
    recording = RecordingModel(title="Creep")
    db.add(recording)
    db.flush()

    first = RecordingService.add_identity(
        db,
        recording=recording,
        provider=" MusicBrainz ",
        identity_type=" Recording_ID ",
        external_id=" mbid-123 ",
        provider_metadata={"score": 95},
    )
    second = RecordingService.add_identity(
        db,
        recording=recording,
        provider="musicbrainz",
        identity_type="recording_id",
        external_id="mbid-123",
        provider_metadata={"score": 100},
    )

    assert first.id == second.id
    assert second.provider == "musicbrainz"
    assert second.identity_type == "recording_id"
    assert second.external_id == "mbid-123"
    assert second.provider_metadata == {"score": 100}
    assert db.query(RecordingIdentityModel).count() == 1


def test_add_identity_rejects_reassignment_to_another_recording(
    db: Session,
) -> None:
    first = RecordingModel(title="Creep")
    second = RecordingModel(title="Creep - live")
    db.add_all([first, second])
    db.flush()
    RecordingService.add_identity(
        db,
        recording=first,
        provider="musicbrainz",
        identity_type="recording_id",
        external_id=MUSICBRAINZ_RECORDING_ID,
    )

    with pytest.raises(RecordingIdentityConflict):
        RecordingService.add_identity(
            db,
            recording=second,
            provider="musicbrainz",
            identity_type="recording_id",
            external_id=MUSICBRAINZ_RECORDING_ID,
        )

    identity = db.query(RecordingIdentityModel).one()
    assert identity.recording_id == first.id


@pytest.mark.parametrize(
    ("provider", "identity_type", "external_id"),
    [
        (" ", "recording_id", "mbid"),
        ("musicbrainz", " ", "mbid"),
        ("musicbrainz", "recording_id", " "),
    ],
)
def test_add_identity_rejects_blank_identity_parts(
    db: Session,
    provider: str,
    identity_type: str,
    external_id: str,
) -> None:
    recording = RecordingModel(title="Creep")
    db.add(recording)
    db.flush()

    with pytest.raises(ValueError, match="required"):
        RecordingService.add_identity(
            db,
            recording=recording,
            provider=provider,
            identity_type=identity_type,
            external_id=external_id,
        )


def test_ensure_recording_for_song_is_idempotent(db: Session) -> None:
    song = _song(db, video_id="video-recording-one")

    first = RecordingService.ensure_recording_for_song(db, song)
    second = RecordingService.ensure_recording_for_song(db, song)

    assert first.id == second.id
    assert song.recording_id == first.id
    assert first.recording_metadata == {"identity_status": "provisional"}
    assert db.query(RecordingModel).count() == 1


def test_musicbrainz_enrichment_leaves_ambiguous_matches_unresolved(
    db: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    song = _song(db, video_id="video-ambiguous")
    _stub_musicbrainz(
        monkeypatch,
        [_musicbrainz_recording(), _musicbrainz_recording()],
    )

    result = RecordingService.enrich_song_from_musicbrainz(db, song)

    assert result is None
    assert song.recording is None
    assert db.query(RecordingIdentityModel).count() == 0


def test_musicbrainz_reuses_canonical_recording_without_replacing_playable_source(
    db: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    first_song = _song(db, video_id="video-official")
    second_song = _song(db, video_id="video-audio-upload")

    release = ReleaseModel(
        artist_id=first_song.artists[0].id,
        release_type="album",
        title="Pablo Honey",
        browse_id="release-browse-id",
    )
    db.add(release)
    db.flush()
    release_track = ReleaseTrackModel(
        release_id=release.id,
        title="Creep",
        position=1,
        musicbrainz_recording_id=MUSICBRAINZ_RECORDING_ID,
        source_song_id=first_song.id,
    )
    db.add(release_track)
    db.flush()

    _stub_musicbrainz(monkeypatch, [_musicbrainz_recording()])

    canonical = RecordingService.enrich_song_from_musicbrainz(db, first_song)
    assert canonical is not None
    db.refresh(release_track)
    assert first_song.recording_id == canonical.id
    assert release_track.recording_id == canonical.id
    assert release_track.source_song_id == first_song.id

    reused = RecordingService.enrich_song_from_musicbrainz(db, second_song)
    db.refresh(release_track)

    assert reused is not None
    assert reused.id == canonical.id
    assert second_song.recording_id == canonical.id
    assert db.query(RecordingModel).count() == 1
    assert release_track.recording_id == canonical.id
    assert release_track.source_song_id == first_song.id
    assert db.query(RecordingIdentityModel).filter_by(
        provider="musicbrainz",
        identity_type="recording_id",
        external_id=MUSICBRAINZ_RECORDING_ID,
    ).count() == 1

"""Read-only report of canonical recordings that may be duplicates.

Nothing is merged or written: every result is a candidate for manual review.
Candidates come from two heuristics:

- **shared external identity**: two recordings carry the same provider id,
  either as a recording identity or as the MusicBrainz recording id stored on
  a release track (an identity conflict to review);
- **title + artist + duration**: same normalized title, same normalized
  artist-credit signature (from the linked playable songs' artists, never the
  uploader text) and durations within :data:`DURATION_TOLERANCE_SECONDS`.

It also lists orphan recordings (no playable song, no release track) and
provisional ones (``recording_metadata.identity_status == "provisional"``).
Ported from the ``refactor-legacy`` branch.
"""

from __future__ import annotations

from collections import defaultdict
from itertools import combinations
from typing import TYPE_CHECKING, Any

from app.core.text import normalize_music_text
from app.features.recordings.models import RecordingIdentityModel, RecordingModel
from app.features.recordings.repository import MUSICBRAINZ, RECORDING_ID
from app.features.releases.models import ReleaseTrackModel
from app.features.songs.models import SongModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

DURATION_TOLERANCE_SECONDS = 5


def _durations_compatible(a: int | None, b: int | None) -> bool:
    return a is None or b is None or abs(a - b) <= DURATION_TOLERANCE_SECONDS


def build_report(db: Session) -> dict[str, Any]:  # noqa: PLR0912
    recordings = (
        db.query(RecordingModel)
        .order_by(RecordingModel.created_at, RecordingModel.id)
        .all()
    )
    by_id = {recording.id: recording for recording in recordings}

    identities_by_recording: dict[str, list[RecordingIdentityModel]] = defaultdict(list)
    identity_buckets: dict[tuple[str, str, str], set[str]] = defaultdict(set)
    for identity in db.query(RecordingIdentityModel).all():
        identities_by_recording[identity.recording_id].append(identity)
        key = (identity.provider, identity.identity_type, identity.external_id)
        identity_buckets[key].add(identity.recording_id)

    tracks_by_recording: dict[str, list[ReleaseTrackModel]] = defaultdict(list)
    for track in db.query(ReleaseTrackModel).filter(
        ReleaseTrackModel.recording_id.isnot(None)
    ):
        if track.recording_id is None:  # excluded by the query; narrows type
            continue
        tracks_by_recording[track.recording_id].append(track)
        if track.musicbrainz_recording_id:
            # Same key the recording identities use, so a release track that
            # points at another recording's MusicBrainz id is caught. (The
            # original used "recording" here and could never match.)
            key = (MUSICBRAINZ, RECORDING_ID, track.musicbrainz_recording_id)
            identity_buckets[key].add(track.recording_id)

    # Artist credits come from the linked playable songs' artists; uploader
    # names are intentionally not treated as artist credits.
    signatures: dict[str, set[str]] = defaultdict(set)
    sources: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for song in db.query(SongModel).filter(SongModel.recording_id.isnot(None)):
        if song.recording_id is None:  # excluded by the query; narrows type
            continue
        names = sorted(
            {normalize_music_text(a.name) for a in song.artists if a.name} - {""}
        )
        if names:
            signatures[song.recording_id].add("|".join(names))
        sources[song.recording_id].append(
            {
                "song_id": song.id,
                "title": song.title,
                "duration": song.duration,
                "artist_names": [a.name for a in song.artists if a.name],
            }
        )

    def details(recording: RecordingModel) -> dict[str, Any]:
        tracks = tracks_by_recording[recording.id]
        return {
            "recording_id": recording.id,
            "title": recording.title,
            "duration": recording.duration,
            "created_at": recording.created_at.isoformat()
            if recording.created_at
            else None,
            "identities": [
                {
                    "provider": i.provider,
                    "identity_type": i.identity_type,
                    "external_id": i.external_id,
                }
                for i in identities_by_recording[recording.id]
            ],
            "playable_source_count": len(sources[recording.id]),
            "playable_sources": sources[recording.id],
            "release_track_count": len(tracks),
            "release_track_refs": [
                {
                    "release_id": t.release_id,
                    "position": t.position,
                    "disc_number": t.disc_number,
                    "title": t.title,
                    "musicbrainz_recording_id": t.musicbrainz_recording_id,
                }
                for t in tracks
            ],
        }

    candidates: list[dict[str, Any]] = []
    seen_pairs: set[tuple[str, str]] = set()

    def new_pair(id_a: str, id_b: str) -> bool:
        pair = (min(id_a, id_b), max(id_a, id_b))
        if id_a == id_b or pair in seen_pairs:
            return False
        seen_pairs.add(pair)
        return True

    for (provider, identity_type, external_id), ids in identity_buckets.items():
        known = sorted(i for i in ids if i in by_id)
        for id_a, id_b in combinations(known, 2):
            if new_pair(id_a, id_b):
                candidates.append(
                    {
                        "candidate_type": "shared_external_identity",
                        "confidence": "identity_conflict_review",
                        "match_reasons": {
                            "provider": provider,
                            "identity_type": identity_type,
                            "external_id": external_id,
                        },
                        "recordings": [details(by_id[id_a]), details(by_id[id_b])],
                    }
                )

    indexed: dict[tuple[str, str], list[RecordingModel]] = defaultdict(list)
    for recording in recordings:
        title = normalize_music_text(recording.title or "")
        if not title:
            continue
        for signature in signatures[recording.id]:
            indexed[(title, signature)].append(recording)
    for (title, signature), members in indexed.items():
        for a, b in combinations(members, 2):
            if _durations_compatible(a.duration, b.duration) and new_pair(a.id, b.id):
                candidates.append(
                    {
                        "candidate_type": "normalized_title_artist_duration",
                        "confidence": "review_required",
                        "match_reasons": {
                            "normalized_title": title,
                            "normalized_artist_credit": signature,
                            "duration_tolerance_seconds": DURATION_TOLERANCE_SECONDS,
                            "durations": [a.duration, b.duration],
                        },
                        "recordings": [details(a), details(b)],
                    }
                )

    orphans = [
        details(r)
        for r in recordings
        if not sources[r.id] and not tracks_by_recording[r.id]
    ]
    provisional = [
        details(r)
        for r in recordings
        if isinstance(r.recording_metadata, dict)
        and r.recording_metadata.get("identity_status") == "provisional"
    ]
    return {
        "report_type": "read_only_recording_duplicate_candidates",
        "heuristics": {
            "title": "exact normalized title",
            "artist": "exact normalized artist-credit signature from linked songs",
            "duration": (
                f"within {DURATION_TOLERANCE_SECONDS} seconds when both are known"
            ),
            "merge_behavior": "none; all results require manual review",
        },
        "recording_count": len(recordings),
        "candidate_pair_count": len(candidates),
        "candidate_pairs": candidates,
        "orphan_recordings": orphans,
        "provisional_recordings": provisional,
    }

"""Read-only canonical recording duplicate-candidate report.

Run from backend: python -m app.scripts.recording_duplicate_report
This script does not modify the database. It emits JSON to stdout.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import unicodedata
from collections import defaultdict
from itertools import combinations

from sqlalchemy.orm import Session

from app.db.base import SessionLocal
from app.db.models import RecordingIdentityModel, RecordingModel, ReleaseTrackModel, SongModel


def normalize(value: str | None) -> str:
    if not value:
        return ""
    value = unicodedata.normalize("NFKD", value).casefold()
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", "", value)


def duration_compatible(a: int | None, b: int | None, tolerance: int = 5) -> bool:
    return a is None or b is None or abs(a - b) <= tolerance


def build_report(db: Session) -> dict:
    recordings = db.query(RecordingModel).order_by(RecordingModel.created_at, RecordingModel.id).all()
    identities = db.query(RecordingIdentityModel).all()
    release_tracks = db.query(ReleaseTrackModel).all()

    identities_by_recording: dict[str, list] = defaultdict(list)
    for identity in identities:
        identities_by_recording[identity.recording_id].append(identity)

    release_tracks_by_recording: dict[str, list] = defaultdict(list)
    for track in release_tracks:
        if track.recording_id:
            release_tracks_by_recording[track.recording_id].append(track)

    # Use the artist credits attached to playable source songs; uploader names
    # are intentionally not treated as artist credits.
    signatures: dict[str, set[str]] = defaultdict(set)
    song_counts: dict[str, int] = defaultdict(int)
    source_details: dict[str, list[dict]] = defaultdict(list)
    for song in db.query(SongModel).all():
        if not song.recording_id:
            continue
        artist_names = sorted({normalize(a.name) for a in song.artists if a.name})
        signature = "|".join(artist_names) if artist_names else ""
        if signature:
            signatures[song.recording_id].add(signature)
        song_counts[song.recording_id] += 1
        source_details[song.recording_id].append({
            "song_id": song.id,
            "title": song.title,
            "duration": song.duration,
            "artist_names": [a.name for a in song.artists if a.name],
        })

    def details(recording: RecordingModel) -> dict:
        return {
            "recording_id": recording.id,
            "title": recording.title,
            "duration": recording.duration,
            "created_at": recording.created_at.isoformat() if recording.created_at else None,
            "identities": [
                {"provider": i.provider, "identity_type": i.identity_type, "external_id": i.external_id}
                for i in identities_by_recording[recording.id]
            ],
            "playable_source_count": song_counts[recording.id],
            "playable_sources": source_details[recording.id],
            "release_track_count": len(release_tracks_by_recording[recording.id]),
            "release_track_refs": [
                {"release_id": t.release_id, "position": t.position, "disc_number": t.disc_number,
                 "title": t.title, "musicbrainz_recording_id": t.musicbrainz_recording_id}
                for t in release_tracks_by_recording[recording.id]
            ],
        }

    # Conservative candidate heuristic: exact normalized title, overlapping
    # artist-credit signatures, and durations within 5 seconds (when known).
    indexed: dict[tuple[str, str], list[RecordingModel]] = defaultdict(list)
    for recording in recordings:
        title = normalize(recording.title)
        if not title:
            continue
        for signature in signatures[recording.id]:
            indexed[(title, signature)].append(recording)

    candidate_groups = []
    seen_pairs: set[tuple[str, str]] = set()
    by_id = {r.id: r for r in recordings}

    # Cross-check MusicBrainz IDs stored on release tracks.
    identity_buckets: dict[tuple[str, str, str], set[str]] = defaultdict(set)
    for identity in identities:
        identity_buckets[(identity.provider, identity.identity_type, identity.external_id)].add(identity.recording_id)
    for track in release_tracks:
        if track.recording_id and track.musicbrainz_recording_id:
            identity_buckets[("musicbrainz", "recording", track.musicbrainz_recording_id)].add(track.recording_id)

    for (provider, identity_type, external_id), recording_ids in identity_buckets.items():
        ids = sorted(recording_ids)
        if len(ids) < 2:
            continue
        for id_a, id_b in combinations(ids, 2):
            pair = tuple(sorted((id_a, id_b)))
            if pair in seen_pairs or id_a not in by_id or id_b not in by_id:
                continue
            seen_pairs.add(pair)
            candidate_groups.append({
                "candidate_type": "shared_external_identity",
                "confidence": "identity_conflict_review",
                "match_reasons": {
                    "provider": provider,
                    "identity_type": identity_type,
                    "external_id": external_id,
                },
                "recordings": [details(by_id[id_a]), details(by_id[id_b])],
            })

    for (title, signature), members in indexed.items():
        if len(members) < 2:
            continue
        for a, b in combinations(members, 2):
            if a.id == b.id or not duration_compatible(a.duration, b.duration):
                continue
            pair = tuple(sorted((a.id, b.id)))
            if pair in seen_pairs:
                continue
            seen_pairs.add(pair)
            candidate_groups.append({
                "candidate_type": "normalized_title_artist_duration",
                "confidence": "review_required",
                "match_reasons": {
                    "normalized_title": title,
                    "normalized_artist_credit": signature,
                    "duration_tolerance_seconds": 5,
                    "durations": [a.duration, b.duration],
                },
                "recordings": [details(a), details(b)],
            })

    orphaned = [
        details(r) for r in recordings
        if song_counts[r.id] == 0 and len(release_tracks_by_recording[r.id]) == 0
    ]
    provisional = [
        details(r) for r in recordings
        if isinstance(r.recording_metadata, dict)
        and r.recording_metadata.get("identity_status") == "provisional"
    ]

    return {
        "report_type": "read_only_recording_duplicate_candidates",
        "heuristics": {
            "title": "exact normalized title",
            "artist": "exact normalized artist-credit signature from linked songs",
            "duration": "within 5 seconds when both durations are present",
            "merge_behavior": "none; all results require manual review",
        },
        "recording_count": len(recordings),
        "candidate_pair_count": len(candidate_groups),
        "candidate_pairs": candidate_groups,
        "orphan_recordings": orphaned,
        "provisional_recordings": provisional,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate a read-only recording duplicate report.")
    parser.add_argument("--output", type=Path, help="Write JSON report to this file instead of stdout.")
    args = parser.parse_args()
    with SessionLocal() as db:
        report = build_report(db)
    rendered = json.dumps(report, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(rendered + "\\n", encoding="utf-8")
        print(f"Report written to {args.output}")
    else:
        print(rendered)


if __name__ == "__main__":
    main()

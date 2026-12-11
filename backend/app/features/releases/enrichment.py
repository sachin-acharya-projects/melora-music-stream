"""Conservative MusicBrainz release resolution and tracklist sync."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from app.features.recordings.matching import build_query, strict_matches
from app.features.recordings.service import MatchStatus
from app.features.releases.repository import ReleaseRepository
from app.integrations.musicbrainz.client import MusicBrainzClient, musicbrainz_client

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.releases.models import ReleaseModel

logger = logging.getLogger(__name__)

MUSICBRAINZ = "musicbrainz"


@dataclass(frozen=True)
class ReleaseEnrichmentResult:
    status: MatchStatus
    track_count: int = 0


def _millis_to_seconds(value: Any) -> int | None:  # noqa: ANN401 - provider JSON
    return round(int(value) / 1000) if value else None


def parse_tracklist(detail: dict[str, Any]) -> list[dict[str, Any]]:
    """Flatten a MusicBrainz release's media into ordered track specs."""
    specs: list[dict[str, Any]] = []
    for disc_number, medium in enumerate(detail.get("media") or [], start=1):
        for position, track in enumerate(medium.get("tracks") or [], start=1):
            recording = track.get("recording") or {}
            title = str(track.get("title") or recording.get("title") or "").strip()
            if not title:
                continue
            specs.append(
                {
                    "title": title,
                    "position": int(track.get("position") or position),
                    "disc_number": int(medium.get("position") or disc_number),
                    "duration": _millis_to_seconds(track.get("length"))
                    or _millis_to_seconds(recording.get("length")),
                    "musicbrainz_track_id": track.get("id"),
                    "musicbrainz_recording_id": recording.get("id"),
                }
            )
    return specs


class ReleaseEnricher:
    def __init__(
        self,
        db: Session,
        *,
        repository: ReleaseRepository | None = None,
        musicbrainz: MusicBrainzClient = musicbrainz_client,
    ) -> None:
        self.db = db
        self.releases = repository or ReleaseRepository(db)
        self.musicbrainz = musicbrainz

    def enrich(
        self, release: ReleaseModel, *, minimum_score: int = 95
    ) -> ReleaseEnrichmentResult:
        """Resolve a release conservatively and synchronize its complete tracklist.

        The existing Melora release row remains the catalogue object.
        MusicBrainz release/release-group IDs are attached as identities; track
        rows are replaced only after a valid, non-empty provider tracklist is
        retrieved, and never when the MusicBrainz release already belongs to a
        different Melora release.
        """
        existing_tracks = self.releases.tracks(release.id)
        # Do not repeat upstream calls once this release has been resolved.
        if (
            existing_tracks
            and all(track.musicbrainz_recording_id for track in existing_tracks)
            and self.releases.has_identity_type(
                release.id, provider=MUSICBRAINZ, identity_type="release_id"
            )
        ):
            return ReleaseEnrichmentResult(MatchStatus.MATCHED, len(existing_tracks))

        artist_names = self.releases.credited_artist_names(release)
        if not release.title or not artist_names:
            return ReleaseEnrichmentResult(MatchStatus.NO_MATCH)

        matches = strict_matches(
            self.musicbrainz.search_releases(
                build_query("release", release.title, artist_names), limit=10
            ),
            title=release.title,
            artist_names=artist_names,
            minimum_score=minimum_score,
        )
        if len(matches) != 1:
            logger.info(
                "MusicBrainz release unresolved for %s (%d strict matches)",
                release.id,
                len(matches),
            )
            return ReleaseEnrichmentResult(MatchStatus.NO_MATCH)

        release_mbid = str(matches[0]["id"])
        owner = self.releases.identity_owner(
            provider=MUSICBRAINZ, identity_type="release_id", external_id=release_mbid
        )
        if owner is not None and owner != release.id:
            # Replacing this release's tracks would duplicate (or steal) a
            # tracklist that belongs to another release: leave it untouched.
            logger.warning(
                "MusicBrainz release %s already belongs to release %s; "
                "skipping tracklist sync for %s",
                release_mbid,
                owner,
                release.id,
            )
            return ReleaseEnrichmentResult(MatchStatus.CONFLICT)

        detail = self.musicbrainz.release(release_mbid)
        specs = parse_tracklist(detail)
        # Never erase a known tracklist because a provider response was partial.
        if not specs:
            return ReleaseEnrichmentResult(MatchStatus.NO_MATCH)

        self._replace_tracks(release, specs)
        self._claim(release, "release_id", release_mbid)
        group_id = (detail.get("release-group") or {}).get("id")
        if group_id:
            self._claim(release, "release_group_id", str(group_id))
        self.db.commit()
        return ReleaseEnrichmentResult(MatchStatus.MATCHED, len(specs))

    def _replace_tracks(
        self, release: ReleaseModel, specs: list[dict[str, Any]]
    ) -> None:
        """Link tracks to existing canonical recordings and playable songs only."""
        recording_by_mbid = self.releases.recording_ids_by_mbid(
            {spec["musicbrainz_recording_id"] for spec in specs} - {None}
        )
        song_by_recording = self.releases.song_ids_by_recording(
            set(recording_by_mbid.values())
        )
        rows = []
        for spec in specs:
            recording_id = recording_by_mbid.get(spec["musicbrainz_recording_id"])
            rows.append(
                {
                    **spec,
                    "recording_id": recording_id,
                    "source_song_id": (
                        song_by_recording.get(recording_id) if recording_id else None
                    ),
                }
            )
        self.releases.replace_tracks(release.id, rows)

    def _claim(
        self, release: ReleaseModel, identity_type: str, external_id: str
    ) -> None:
        owner = self.releases.identity_owner(
            provider=MUSICBRAINZ, identity_type=identity_type, external_id=external_id
        )
        if owner is None:
            self.releases.add_identity(
                release.id,
                provider=MUSICBRAINZ,
                identity_type=identity_type,
                external_id=external_id,
            )
        elif owner != release.id:
            logger.warning(
                "MusicBrainz %s %s is already assigned to another release",
                identity_type,
                external_id,
            )

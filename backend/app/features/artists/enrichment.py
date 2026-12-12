"""MusicBrainz artist identity matching (via the shared MusicBrainz client)."""

from __future__ import annotations

import logging
from typing import Any

from app.core.text import normalize_music_text
from app.integrations.musicbrainz.client import (
    MusicBrainzError,
    musicbrainz_client,
)

logger = logging.getLogger(__name__)

MIN_MATCH_SCORE = 95

_ENTITY_TYPES = {
    "Person": "person",
    "Group": "group",
    "Orchestra": "orchestra",
    "Choir": "choir",
    "Character": "character",
    "Other": "other",
}


class ArtistEnricher:
    """MusicBrainz artist metadata enrichment. Best-effort, never raises."""

    @staticmethod
    def search(query: str, *, limit: int = 5) -> list[dict[str, Any]]:
        try:
            return musicbrainz_client.search_artists(query, limit=limit)
        except MusicBrainzError:
            logger.warning("MusicBrainz search failed for %r", query)
            return []

    @staticmethod
    def artist_genres(musicbrainz_id: str) -> list[str]:
        """Genre tags for a MusicBrainz artist (lookup with ``inc=genres``)."""
        try:
            return musicbrainz_client.artist_genres(musicbrainz_id)
        except MusicBrainzError:
            logger.warning("MusicBrainz lookup failed for %s", musicbrainz_id)
            return []

    @staticmethod
    def enrich(name: str) -> dict[str, Any] | None:
        """Look up an artist and return fields to merge into the ArtistModel."""
        results = ArtistEnricher.search(name, limit=10)
        if not results:
            return None

        requested_name = normalize_music_text(name)
        if not requested_name:
            return None
        exact_matches = [
            item
            for item in results
            if normalize_music_text(str(item.get("name") or "")) == requested_name
            and int(item.get("score") or 0) >= MIN_MATCH_SCORE
            and item.get("id")
        ]
        if len(exact_matches) != 1:
            logger.info(
                "MusicBrainz identity unresolved for %r (%d exact candidates)",
                name,
                len(exact_matches),
            )
            return None

        best = exact_matches[0]
        mbid = str(best["id"])
        fields: dict[str, Any] = {
            "external_ids": {"musicbrainz_id": mbid},
            "identity": {
                "entity_type": _ENTITY_TYPES.get(
                    str(best.get("type") or ""), "unknown"
                ),
                "status": "verified",
                "confidence": min(1.0, int(best.get("score") or 0) / 100),
                "source": "musicbrainz",
            },
        }
        if best.get("disambiguation"):
            fields["bio"] = best["disambiguation"]
        genres = ArtistEnricher.artist_genres(mbid)
        if genres:
            fields["genres"] = genres
        return fields

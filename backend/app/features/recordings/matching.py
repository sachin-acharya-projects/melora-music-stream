"""Strict, provider-agnostic matching rules for MusicBrainz search results."""

from __future__ import annotations

from typing import Any

from app.core.text import normalize_music_text
from app.integrations.musicbrainz.client import quote_query_value


def credit_names(item: dict[str, Any]) -> set[str]:
    """Normalized artist-credit names of a MusicBrainz recording/release."""
    names: set[str] = set()
    for credit in item.get("artist-credit") or []:
        if not isinstance(credit, dict):
            continue
        name = credit.get("name") or (credit.get("artist") or {}).get("name") or ""
        names.add(normalize_music_text(str(name)))
    return names


def build_query(field: str, title: str, artist_names: list[str]) -> str:
    """``field:"title" AND artist:"a" AND artist:"b"`` with values escaped."""
    clauses = [f'{field}:"{quote_query_value(title)}"']
    clauses += [f'artist:"{quote_query_value(name)}"' for name in artist_names]
    return " AND ".join(clauses)


def strict_matches(
    items: list[dict[str, Any]],
    *,
    title: str,
    artist_names: list[str],
    minimum_score: int,
) -> list[dict[str, Any]]:
    """Items whose score, normalized title and full artist credit all match."""
    expected_title = normalize_music_text(title)
    expected_artists = {normalize_music_text(name) for name in artist_names}
    if not expected_title or "" in expected_artists:
        return []  # nothing to compare on: never "match" empty names
    return [
        item
        for item in items
        if item.get("id")
        and int(item.get("score") or 0) >= minimum_score
        and normalize_music_text(str(item.get("title") or "")) == expected_title
        and expected_artists.issubset(credit_names(item))
    ]


def within_duration(
    item: dict[str, Any], duration_seconds: int | None, tolerance_seconds: int
) -> bool:
    """True when either length is unknown or they differ by <= tolerance."""
    remote_length = item.get("length")
    if not duration_seconds or not remote_length:
        return True
    return abs(int(remote_length) / 1000 - duration_seconds) <= tolerance_seconds

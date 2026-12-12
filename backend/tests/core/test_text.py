import pytest
from sqlalchemy.orm import Session

from app.core.text import normalize_music_text
from app.features.artists.discography import ArtistDiscographyService
from app.features.recordings.matching import strict_matches
from app.integrations.ytmusic.client import ytmusic_service


@pytest.mark.parametrize(
    ("a", "b"),
    [
        ("Beyoncé", "Beyonce"),
        ("1974 A.D.", "1974 AD"),
        ("Nepathya", "nepathya!"),
        ("नेपथ्य", "नेपथ्य "),
    ],
)
def test_equivalent_names_match(a: str, b: str) -> None:
    assert normalize_music_text(a) == normalize_music_text(b)


@pytest.mark.parametrize(
    ("a", "b"),
    [
        ("नेपथ्य", "सजन राज वैद्य"),  # Nepathya vs Sajjan Raj Vaidya
        ("방탄소년단", "블랙핑크"),  # BTS vs BLACKPINK
        ("Radiohead", "Radio Head 2"),
    ],
)
def test_distinct_non_latin_names_stay_distinct(a: str, b: str) -> None:
    # The old ASCII-only filter reduced every non-Latin name to "".
    assert normalize_music_text(a)
    assert normalize_music_text(a) != normalize_music_text(b)


def test_ytmusic_artist_resolution_does_not_cross_match_scripts(
    db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        ytmusic_service,
        "search_raw",
        lambda query, **_kw: [{"artist": "सजन राज वैद्य", "browseId": "UCsajjan"}],
    )
    service = ArtistDiscographyService(db)
    assert service.find_ytmusic_artist_id("नेपथ्य") is None
    assert service.find_ytmusic_artist_id("सजन राज वैद्य") == "UCsajjan"


def test_strict_matches_never_match_on_empty_names() -> None:
    item = {"id": "x", "score": 100, "title": "!!!", "artist-credit": [{"name": "?"}]}
    assert (
        strict_matches([item], title="...", artist_names=["?"], minimum_score=0) == []
    )

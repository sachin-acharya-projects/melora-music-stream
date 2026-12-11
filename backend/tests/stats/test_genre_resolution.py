from sqlalchemy.orm import Session

from app.features.stats.genres import PENDING_PREFIX, GenreService
from app.integrations.cache import get_redis


def test_cache_miss_never_calls_musicbrainz_and_queues_lookup(
    db: Session, monkeypatch
) -> None:
    def fail(name: str) -> list[str]:
        raise AssertionError

    monkeypatch.setattr(GenreService, "_resolve_musicbrainz", staticmethod(fail))

    assert GenreService(db).cached_artist_genres("Coldplay") == []
    assert get_redis().get(PENDING_PREFIX + "coldplay") == "Coldplay"


def test_worker_resolves_pending_names(db: Session, monkeypatch) -> None:
    GenreService(db).cached_artist_genres("Coldplay")
    monkeypatch.setattr(
        GenreService, "_resolve_musicbrainz", staticmethod(lambda name: ["rock"])
    )

    assert GenreService.resolve_pending(limit=10) == 1

    assert GenreService(db).cached_artist_genres("Coldplay") == ["rock"]
    assert get_redis().get(PENDING_PREFIX + "coldplay") is None

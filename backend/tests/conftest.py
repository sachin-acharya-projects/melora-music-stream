import os
from collections.abc import Generator
from contextlib import asynccontextmanager

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

# Register the bug-reporter routes for the whole test suite. Must run before
# any app import so Settings() picks it up.
os.environ.setdefault("ENABLE_BUGREPORTER", "true")

from app.core.rate_limit import rate_limiter
from app.db.base import Base
from app.db.session import get_db
from app.features.artists.suggestions import (
    _SUGGESTIONS_CACHE,
    ArtistSuggestionService,
)
from app.features.auth.service import AuthService
from app.features.stats.genres import GenreService
from app.features.users.models import UserModel, UserRole
from app.integrations.cache import memory_cache
from app.integrations.cache.redis import get_redis
from app.integrations.ytmusic.client import ytmusic_service
from app.main import app
from tests import network_guard
from tests.fake_redis import FakeRedis

network_guard.install()

# Swap the real connection for an in-memory fake *before* any test runs, so the
# suite can never read from or flush the Redis configured via REDIS_URL.
_FAKE_REDIS = FakeRedis()
get_redis()._client = _FAKE_REDIS  # type: ignore[assignment]


@pytest.fixture(name="db")
def db_session() -> Generator[Session, None, None]:
    """Create an in-memory SQLite database for testing."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=engine)
    test_session_factory = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = test_session_factory()

    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(name="client")
def client(db: Session) -> Generator[TestClient, None, None]:
    """Create a test client with DB override and lifespan mocked out."""

    def override_get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = override_get_db

    @asynccontextmanager
    async def _noop_lifespan(_application: FastAPI):
        yield

    app.router.lifespan_context = _noop_lifespan  # type: ignore[assignment]

    with TestClient(app, raise_server_exceptions=False) as c:
        yield c

    app.dependency_overrides.clear()


@pytest.fixture(name="test_user")
def test_user(db: Session) -> UserModel:
    """Create a test user."""
    user = UserModel(
        id="test-user-id",
        email="test@example.com",
        username="testuser",
        display_name="Test User",
        role=UserRole.USER,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture(name="admin_user")
def admin_user(db: Session) -> UserModel:
    """Create an admin user."""
    user = UserModel(
        id="admin-user-id",
        email="admin@example.com",
        username="admin",
        display_name="Admin User",
        role=UserRole.ADMIN,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture(name="auth_headers")
def auth_headers(test_user: UserModel) -> dict[str, str]:
    """Create auth headers for the test user."""
    tokens = AuthService.create_tokens_for_user(test_user)
    return {"Authorization": f"Bearer {tokens['access_token']}"}


@pytest.fixture(autouse=True)
def clear_artist_suggestions_cache() -> None:
    """Reset the per-user suggestion cache between tests."""
    _SUGGESTIONS_CACHE.clear()


@pytest.fixture(autouse=True)
def clear_cache_layers() -> None:
    """Reset the shared cache tiers and rate limiter between tests.

    Redis is replaced by an in-memory fake for the whole suite (see above), so
    flushing it here only clears test state and never touches a real server.
    """
    memory_cache.clear()
    rate_limiter.clear()
    _FAKE_REDIS.flushall()


class OfflineYTMusic:
    """Default YTMusic client for tests: every call fails like a network error."""

    def __getattr__(self, name: str):
        def _unavailable(*_args, **_kwargs):
            raise ConnectionError(f"YTMusic.{name} is offline in tests")  # noqa: TRY003

        return _unavailable


@pytest.fixture(autouse=True)
def offline_ytmusic(monkeypatch: pytest.MonkeyPatch) -> None:
    """Route the shared YTMusic client to an offline stub; tests may re-patch."""
    monkeypatch.setattr(ytmusic_service, "_client_instance", OfflineYTMusic())


@pytest.fixture(autouse=True)
def offline_artist_discovery(monkeypatch: pytest.MonkeyPatch) -> None:
    """Disable network discovery so featured suggestions fall back to the
    deterministic genre-based path during tests."""
    monkeypatch.setattr(
        ArtistSuggestionService,
        "_discover_related_artists",
        lambda self, user_id: [],
    )


@pytest.fixture(autouse=True)
def offline_genre_resolution(monkeypatch: pytest.MonkeyPatch) -> None:
    """Disable MusicBrainz genre lookups; individual tests may re-patch."""
    monkeypatch.setattr(
        GenreService,
        "_resolve_musicbrainz",
        staticmethod(lambda name: []),
    )


@pytest.fixture(name="admin_headers")
def admin_headers(admin_user: UserModel) -> dict[str, str]:
    """Create auth headers for the admin user."""
    tokens = AuthService.create_tokens_for_user(admin_user)
    return {"Authorization": f"Bearer {tokens['access_token']}"}

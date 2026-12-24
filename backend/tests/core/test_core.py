"""Config validation, Redis resilience, health and app wiring."""

from typing import Any

import pytest
import redis
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.core.config import DEFAULT_JWT_SECRET, DEFAULT_SESSION_SECRET, Settings
from app.core.text import contains_pattern, escape_like
from app.db.session import get_db
from app.integrations.cache.redis import CircuitBreaker, RedisClient
from app.main import app
from tests.fake_redis import FakeRedis

# Raw env-style input; Settings validates and coerces it like real env vars.
SAFE: dict[str, Any] = {
    "ENVIRONMENT": "production",
    "JWT_SECRET_KEY": "jwt-" + "x" * 40,
    "SESSION_SECRET_KEY": "session-" + "y" * 40,
    "BACKEND_CORS_ORIGINS": ["https://melora.example"],
}


class TestProductionSettings:
    def test_safe_production_settings_load(self) -> None:
        assert Settings(**SAFE).is_production

    @pytest.mark.parametrize(
        "override",
        [
            {"JWT_SECRET_KEY": DEFAULT_JWT_SECRET},
            {"SESSION_SECRET_KEY": DEFAULT_SESSION_SECRET},
            {"BACKEND_CORS_ORIGINS": ["*"]},
            {"SESSION_SECRET_KEY": SAFE["JWT_SECRET_KEY"]},
        ],
    )
    def test_insecure_production_settings_fail(self, override: dict[str, Any]) -> None:
        with pytest.raises(ValidationError, match="Refusing to start in production"):
            Settings(**{**SAFE, **override})

    def test_development_defaults_still_work(self) -> None:
        settings = Settings(ENVIRONMENT="development")
        assert settings.JWT_SECRET_KEY == DEFAULT_JWT_SECRET
        assert settings.WORKERS_IN_PROCESS is False


class TestLikeEscaping:
    def test_wildcards_are_escaped(self) -> None:
        assert escape_like("100%_off\\") == "100\\%\\_off\\\\"
        assert contains_pattern("a%") == "%a\\%%"


class _DownRedis(FakeRedis):
    calls = 0

    def get(self, key: str) -> str | None:
        type(self).calls += 1
        raise redis.TimeoutError


class TestRedisClient:
    def _client(self, fake: FakeRedis) -> RedisClient:
        client = object.__new__(RedisClient)
        client.breaker = CircuitBreaker(threshold=2, cooldown=60)
        client._client = fake  # type: ignore[assignment]
        return client

    def test_timeouts_are_misses_and_open_the_circuit(self) -> None:
        client = self._client(_DownRedis())
        assert client.get("k") is None
        assert client.get("k") is None
        assert client.get("k") is None  # circuit open: Redis not called
        assert _DownRedis.calls == 2

    def test_corrupt_json_is_a_miss_and_dropped(self) -> None:
        fake = FakeRedis()
        fake.set("k", "{not json")
        client = self._client(fake)
        assert client.get("k") is None
        assert fake.get("k") is None

    def test_roundtrip(self) -> None:
        client = self._client(FakeRedis())
        assert client.set("k", {"a": 1}, 10)
        assert client.get("k") == {"a": 1}

    def test_key_prefix_is_applied_and_hidden(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        # The shared Valkey's ACL only lets melora touch "melora:*" keys.
        monkeypatch.setattr(
            "app.integrations.cache.redis.settings.REDIS_KEY_PREFIX", "melora:"
        )
        fake = FakeRedis()
        client = self._client(fake)
        assert client.set("genres:pending:x", "X", 10)
        assert fake.get("melora:genres:pending:x") is not None
        assert fake.get("genres:pending:x") is None
        assert client.get("genres:pending:x") == "X"
        # scan returns caller-side keys, which round-trip through get/delete
        assert client.scan("genres:pending:*", limit=10) == ["genres:pending:x"]
        assert client.set_hash("h", {"f": 1})
        assert client.get_hash("h") == {"f": 1}
        assert client.incr("n") == 1
        assert client.exists("n")
        assert client.pop("genres:pending:x") == "X"
        assert client.invalidate_pattern("*") == 2
        assert fake.get("melora:n") is None


def test_health_degraded_when_database_fails(
    client: TestClient, caplog: pytest.LogCaptureFixture
) -> None:
    class BrokenSession:
        def execute(self, *_args: object) -> None:
            raise OperationalError("SELECT 1", {}, Exception("down"))  # noqa: TRY003

    app.dependency_overrides[get_db] = BrokenSession
    with caplog.at_level("WARNING", logger="app.features.health.router"):
        response = client.get("/api/v1/health")
    assert response.status_code == 503
    assert response.json() == {"status": "degraded"}
    # The reason must reach the logs, or a failing deploy shows a bare 503.
    assert "database unavailable: OperationalError" in caplog.text


def test_sqladmin_is_mounted_under_sqladmin(client: TestClient, db: Session) -> None:
    paths = {getattr(route, "path", "") for route in app.routes}
    assert "/sqladmin" in paths
    assert "/admin" not in paths

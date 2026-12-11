import time
from typing import Any

from starlette.requests import Request

from app.core import security
from app.core.messages import Messages
from app.features.auth.router import _pending_oauth_url
from app.features.auth.service import AuthService
from app.features.users.models import UserModel


class TestAuthMe:
    def test_returns_current_user(
        self, client, test_user: UserModel, auth_headers: dict[str, Any]
    ) -> None:
        response = client.get("/api/v1/auth/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "test@example.com"
        assert data["username"] == "testuser"

    def test_unauthenticated(self, client) -> None:
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401

    def test_deactivated_user_gets_clear_message(self, client, db) -> None:
        user = UserModel(
            id="user-inactive",
            email="inactive@example.com",
            username="inactive",
            role="user",
            is_active=False,
        )
        db.add(user)
        db.commit()

        token = security.create_access_token(
            {"sub": "user-inactive", "email": "inactive@example.com"}
        )
        response = client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 403
        assert response.json()["detail"] == Messages.ACCOUNT_DEACTIVATED


class TestAuthRefresh:
    def test_refresh_token(self, client, test_user: UserModel) -> None:
        tokens = AuthService.create_tokens_for_user(test_user)
        response = client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data

    def test_invalid_refresh_token(self, client) -> None:
        response = client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": "invalid"},
        )
        assert response.status_code == 401

    def test_missing_refresh_token(self, client) -> None:
        response = client.post("/api/v1/auth/refresh", json={})
        assert response.status_code == 400

    def test_deactivated_user_gets_clear_message(self, client, db) -> None:
        user = UserModel(
            id="user-inactive",
            email="inactive@example.com",
            username="inactive",
            role="user",
            is_active=False,
        )
        db.add(user)
        db.commit()

        tokens = AuthService.create_tokens_for_user(user)
        response = client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )
        assert response.status_code == 403
        assert response.json()["detail"] == Messages.ACCOUNT_DEACTIVATED


class TestAuthLogout:
    def test_logout_requires_auth(self, client) -> None:
        assert client.post("/api/v1/auth/logout").status_code == 401

    def test_logout_revokes_tokens(
        self, client, test_user: UserModel, auth_headers: dict[str, Any]
    ) -> None:
        tokens = AuthService.create_tokens_for_user(test_user)
        response = client.post("/api/v1/auth/logout", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["message"] == "Logged out successfully"

        assert client.get("/api/v1/auth/me", headers=auth_headers).status_code == 401
        refresh = client.post(
            "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
        )
        assert refresh.status_code == 401


class TestCodeExchange:
    def test_exchange_returns_tokens_once(
        self, client, db, test_user: UserModel
    ) -> None:
        code = AuthService(db).issue_login_code(test_user)
        response = client.post("/api/v1/auth/exchange", json={"code": code})
        assert response.status_code == 200
        body = response.json()
        assert set(body) == {"access_token", "refresh_token", "token_type"}
        assert body["token_type"] == "bearer"

        again = client.post("/api/v1/auth/exchange", json={"code": code})
        assert again.status_code == 401

    def test_exchange_requires_code(self, client) -> None:
        assert client.post("/api/v1/auth/exchange", json={}).status_code == 422


class TestHealth:
    def test_health_ok(self, client) -> None:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


class TestAuthLoginRequiresConfig:
    def test_login_redirects(self, client) -> None:
        response = client.get("/api/v1/auth/login", follow_redirects=False)
        # Without Google OAuth configured, should return 500
        assert response.status_code == 500


def _request_with_session(session: dict[str, Any]) -> Request:
    return Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/api/v1/auth/login",
            "headers": [],
            "query_string": b"",
            "session": session,
        }
    )


class TestPendingOAuthUrl:
    def test_returns_unexpired_pending_url(self) -> None:
        session = {
            "_state_google_abc": {
                "data": {
                    "url": "https://accounts.google.com/o/oauth2/v2/auth?state=abc"
                },
                "exp": time.time() + 60,
            }
        }
        assert (
            _pending_oauth_url(_request_with_session(session))
            == "https://accounts.google.com/o/oauth2/v2/auth?state=abc"
        )

    def test_ignores_expired_pending_state(self) -> None:
        session = {
            "_state_google_abc": {
                "data": {
                    "url": "https://accounts.google.com/o/oauth2/v2/auth?state=abc"
                },
                "exp": time.time() - 10,
            }
        }
        assert _pending_oauth_url(_request_with_session(session)) is None

    def test_ignores_unrelated_session_keys(self) -> None:
        session = {"other": "value"}
        assert _pending_oauth_url(_request_with_session(session)) is None

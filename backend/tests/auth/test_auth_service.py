import httpx
import pytest
from sqlalchemy.orm import Session

from app.core import security
from app.core.config import settings
from app.core.exceptions import DomainError
from app.core.messages import Messages
from app.features.auth.service import AuthService
from app.features.users.models import UserModel, UserRole


def _inactive_user(db: Session) -> UserModel:
    user = UserModel(
        id="user-inactive",
        email="inactive@example.com",
        username="inactive",
        role=UserRole.USER,
        is_active=False,
    )
    db.add(user)
    db.commit()
    return user


class TestPasswordHashing:
    def test_hash_and_verify(self) -> None:
        password = "testpassword123"
        hashed = security.hash_password(password)
        assert hashed != password
        assert security.verify_password(password, hashed)

    def test_verify_wrong_password(self) -> None:
        password = "testpassword123"
        hashed = security.hash_password(password)
        assert not security.verify_password("wrongpassword", hashed)


class TestJWT:
    def test_create_and_decode_access_token(self) -> None:
        data = {"sub": "user-123", "email": "test@example.com"}
        token = security.create_access_token(data)
        payload = security.decode_token(token)
        assert payload is not None
        assert payload["sub"] == "user-123"
        assert payload["email"] == "test@example.com"
        assert payload["type"] == "access"

    def test_create_and_decode_refresh_token(self) -> None:
        data = {"sub": "user-123", "email": "test@example.com"}
        token = security.create_refresh_token(data)
        payload = security.decode_token(token)
        assert payload is not None
        assert payload["sub"] == "user-123"
        assert payload["type"] == "refresh"

    def test_decode_invalid_token(self) -> None:
        assert security.decode_token("invalid-token") is None


class TestRefresh:
    def test_valid_refresh_token(self, db: Session, test_user: UserModel) -> None:
        tokens = AuthService.create_tokens_for_user(test_user)
        refreshed = AuthService(db).refresh(tokens["refresh_token"])
        payload = security.decode_token(refreshed["access_token"])
        assert payload is not None
        assert payload["sub"] == test_user.id

    def test_empty_token_raises(self, db: Session) -> None:
        with pytest.raises(DomainError) as excinfo:
            AuthService(db).refresh("")
        assert excinfo.value.status_code == 400

    def test_access_token_rejected(self, db: Session, test_user: UserModel) -> None:
        tokens = AuthService.create_tokens_for_user(test_user)
        with pytest.raises(DomainError) as excinfo:
            AuthService(db).refresh(tokens["access_token"])
        assert excinfo.value.status_code == 401

    def test_missing_user_raises_generic_message(self, db: Session) -> None:
        token = security.create_refresh_token({"sub": "missing", "email": "x@y.com"})
        with pytest.raises(DomainError) as excinfo:
            AuthService(db).refresh(token)
        assert excinfo.value.status_code == 401
        assert excinfo.value.detail == Messages.USER_NOT_FOUND_OR_INACTIVE

    def test_deactivated_user_raises_clear_message(self, db: Session) -> None:
        user = _inactive_user(db)
        tokens = AuthService.create_tokens_for_user(user)
        with pytest.raises(DomainError) as excinfo:
            AuthService(db).refresh(tokens["refresh_token"])
        assert excinfo.value.status_code == 403
        assert excinfo.value.detail == Messages.ACCOUNT_DEACTIVATED


class TestUserFromToken:
    def test_valid_token_returns_user(self, db: Session, test_user: UserModel) -> None:
        token = AuthService.create_tokens_for_user(test_user)["access_token"]
        user = AuthService(db).user_from_access_token(token)
        assert user.id == test_user.id
        assert user.email == test_user.email

    def test_none_token_raises(self, db: Session) -> None:
        with pytest.raises(DomainError):
            AuthService(db).user_from_access_token(None)

    def test_invalid_token_raises(self, db: Session) -> None:
        with pytest.raises(DomainError):
            AuthService(db).user_from_access_token("invalid-token")

    def test_optional_none_returns_none(self, db: Session) -> None:
        assert AuthService(db).optional_user_from_access_token(None) is None

    def test_optional_valid_token_returns_user(
        self, db: Session, test_user: UserModel
    ) -> None:
        token = AuthService.create_tokens_for_user(test_user)["access_token"]
        user = AuthService(db).optional_user_from_access_token(token)
        assert user is not None
        assert user.id == test_user.id

    def test_deactivated_user_raises_clear_message(self, db: Session) -> None:
        _inactive_user(db)
        token = security.create_access_token(
            {"sub": "user-inactive", "email": "inactive@example.com"}
        )
        with pytest.raises(DomainError) as excinfo:
            AuthService(db).user_from_access_token(token)
        assert excinfo.value.status_code == 403
        assert excinfo.value.detail == Messages.ACCOUNT_DEACTIVATED

    def test_missing_user_raises_generic_message(self, db: Session) -> None:
        token = security.create_access_token({"sub": "missing", "email": "x@y.com"})
        with pytest.raises(DomainError) as excinfo:
            AuthService(db).user_from_access_token(token)
        assert excinfo.value.status_code == 401
        assert excinfo.value.detail == Messages.USER_NOT_FOUND_OR_INACTIVE

    def test_legacy_token_without_version_is_accepted(
        self, db: Session, test_user: UserModel
    ) -> None:
        token = security.create_access_token(
            {"sub": test_user.id, "email": test_user.email}
        )
        assert AuthService(db).user_from_access_token(token).id == test_user.id


class TestLogoutRevokesTokens:
    def test_logout_rejects_old_access_and_refresh_tokens(
        self, db: Session, test_user: UserModel
    ) -> None:
        tokens = AuthService.create_tokens_for_user(test_user)
        AuthService(db).logout(test_user)

        with pytest.raises(DomainError) as excinfo:
            AuthService(db).user_from_access_token(tokens["access_token"])
        assert excinfo.value.status_code == 401
        with pytest.raises(DomainError) as excinfo:
            AuthService(db).refresh(tokens["refresh_token"])
        assert excinfo.value.status_code == 401

    def test_tokens_issued_after_logout_work(
        self, db: Session, test_user: UserModel
    ) -> None:
        AuthService(db).logout(test_user)
        tokens = AuthService.create_tokens_for_user(test_user)
        assert security.decode_token(tokens["access_token"])["ver"] == 1  # type: ignore[index]
        assert AuthService(db).user_from_access_token(tokens["access_token"])


class TestLoginCodes:
    def test_code_is_single_use(self, db: Session, test_user: UserModel) -> None:
        service = AuthService(db)
        code = service.issue_login_code(test_user)
        tokens = service.exchange_login_code(code)
        assert security.decode_token(tokens["access_token"])["sub"] == test_user.id  # type: ignore[index]
        with pytest.raises(DomainError) as excinfo:
            service.exchange_login_code(code)
        assert excinfo.value.status_code == 401

    def test_unknown_code_rejected(self, db: Session) -> None:
        with pytest.raises(DomainError):
            AuthService(db).exchange_login_code("nope")

    def test_code_ttl_is_sixty_seconds(self) -> None:
        assert settings.OAUTH_CODE_TTL_SECONDS == 60


class TestRequireRole:
    def test_valid_role_passes(self) -> None:
        user = UserModel(role=UserRole.USER, is_active=True)
        AuthService.require_role(user, UserRole.USER, UserRole.ADMIN)

    def test_invalid_role_raises(self) -> None:
        user = UserModel(role=UserRole.USER, is_active=True)
        with pytest.raises(DomainError):
            AuthService.require_role(user, UserRole.ADMIN)


class TestCreateTokensForUser:
    def test_creates_both_tokens(self) -> None:
        user = UserModel(
            id="user-123",
            email="test@example.com",
            username="testuser",
            role=UserRole.USER,
            is_active=True,
        )
        tokens = AuthService.create_tokens_for_user(user)
        assert "access_token" in tokens
        assert "refresh_token" in tokens
        assert len(tokens["access_token"]) > 0
        assert len(tokens["refresh_token"]) > 0


class TestSaveAvatar:
    def _point_media_at(self, monkeypatch, tmp_path) -> None:
        monkeypatch.setattr(
            type(settings), "media_path", property(lambda self: tmp_path)
        )

    def test_saves_under_media(self, tmp_path, monkeypatch) -> None:
        class FakeResponse:
            def raise_for_status(self) -> None:
                return None

            content: bytes = b"fake-image-bytes"

        monkeypatch.setattr(
            "app.integrations.google.httpx.get",
            lambda *args, **kwargs: FakeResponse(),
        )
        self._point_media_at(monkeypatch, tmp_path)

        result = AuthService.save_avatar("123", "http://example.com/pic.jpg")

        assert result == "/media/avatars/google_123.jpg"
        saved = tmp_path / "avatars" / "google_123.jpg"
        assert saved.exists()
        assert saved.read_bytes() == b"fake-image-bytes"

    def test_returns_existing_without_download(self, tmp_path, monkeypatch) -> None:
        self._point_media_at(monkeypatch, tmp_path)
        avatar_dir = tmp_path / "avatars"
        avatar_dir.mkdir(parents=True)
        (avatar_dir / "google_123.jpg").write_bytes(b"existing")

        def fail(*args, **kwargs):
            raise AssertionError()

        monkeypatch.setattr("app.integrations.google.httpx.get", fail)

        result = AuthService.save_avatar("123", "http://example.com/pic.jpg")

        assert result == "/media/avatars/google_123.jpg"

    def test_returns_none_on_download_failure(self, tmp_path, monkeypatch) -> None:
        def raise_error(*args, **kwargs):
            raise httpx.ConnectError("down")

        monkeypatch.setattr("app.integrations.google.httpx.get", raise_error)
        self._point_media_at(monkeypatch, tmp_path)

        result = AuthService.save_avatar("123", "http://example.com/pic.jpg")

        assert result is None


class TestUpsertGoogleUser:
    def test_creates_new_user(self, db: Session) -> None:
        user = AuthService(db).upsert_google_user(
            google_id="google-123", email="new@example.com", name="New User"
        )
        assert user.email == "new@example.com"
        assert user.oauth_provider == "google"
        assert user.oauth_id == "google-123"
        assert user.role == UserRole.USER

    def test_root_admin_email_is_admin_from_first_sign_in(
        self, db: Session, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setattr(
            "app.features.auth.service.settings.ROOT_ADMIN_EMAIL", " Root@Example.com "
        )
        root = AuthService(db).upsert_google_user(
            google_id="g-root", email="root@example.com", name="Root"
        )
        other = AuthService(db).upsert_google_user(
            google_id="g-other", email="other@example.com", name="Other"
        )
        assert root.role == UserRole.ADMIN
        assert other.role == UserRole.USER

    def test_updates_existing_user(self, db: Session) -> None:
        existing = UserModel(
            email="existing@example.com",
            username="existing",
            oauth_provider="google",
            oauth_id="old-id",
        )
        db.add(existing)
        db.commit()

        user = AuthService(db).upsert_google_user(
            google_id="new-id", email="existing@example.com", name="Updated Name"
        )
        assert user.id == existing.id
        assert user.display_name == "Updated Name"

    def test_deactivated_existing_user_raises_clear_message(self, db: Session) -> None:
        existing = UserModel(
            email="inactive@example.com",
            username="inactive",
            oauth_provider="google",
            oauth_id="old-id",
            is_active=False,
        )
        db.add(existing)
        db.commit()

        with pytest.raises(DomainError) as excinfo:
            AuthService(db).upsert_google_user(
                google_id="new-id",
                email="inactive@example.com",
                name="Updated Name",
            )
        assert excinfo.value.status_code == 403
        assert excinfo.value.detail == Messages.ACCOUNT_DEACTIVATED

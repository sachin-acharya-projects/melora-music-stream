"""Application settings.

Importing this module has no side effects beyond reading the environment:
directories are created by :func:`ensure_data_dirs` at startup, not on import.
"""

from pathlib import Path
from typing import Literal, Self

from pydantic import model_validator
from pydantic_settings import BaseSettings

DEFAULT_JWT_SECRET = "change-me-in-production-use-a-random-secret"  # noqa: S105
DEFAULT_SESSION_SECRET = "change-me-in-production-session-secret"  # noqa: S105


class InsecureSettingsError(ValueError):
    """Raised when production settings use development defaults."""


class Settings(BaseSettings):
    PROJECT_NAME: str = "Melora Backend"
    API_V1_STR: str = "/api/v1"
    PORT: int = 8000
    DEBUG: bool = False
    ENVIRONMENT: Literal["development", "production"] = "development"

    # Background workers. In production they run in their own process
    # (``python -m app.workers``); set True only as a dev convenience to run
    # them in a background thread of the API process.
    WORKERS_IN_PROCESS: bool = False
    WORKER_STARTUP_MAX_WAIT_SECONDS: int = 300

    # Storage
    DOWNLOADS_DIR: str = "downloads"
    DOWNLOADS_MAX_FILES: int = 200
    DOWNLOADS_MAX_AGE_HOURS: int = 24
    DOWNLOADS_PER_USER_PER_HOUR: int = 30
    CACHE_DIR: str = "cache"
    MEDIA_DIR: str = "media"
    MEDIA_URL_PREFIX: str = "/media"
    AVATARS_DIR: str = "avatars"
    LOGS_DIR: str = "logs"
    MAX_CACHE_SIZE_GB: int = 10
    CACHE_TTL_HOURS: int = 72
    CACHE_ENABLED: bool = True

    # Database
    DATABASE_URL: str = "sqlite:///./melora.db"

    # CORS
    BACKEND_CORS_ORIGINS: list[str] = ["*"]

    # Redis
    # redis://[user:password@]host:port/db. In production this is the homelab's shared
    # Valkey, where melora's ACL user may only touch keys starting with REDIS_KEY_PREFIX.
    REDIS_URL: str = "redis://localhost:6379/0"
    # Prepended to every key (e.g. "melora:"); empty for a dedicated local Redis.
    REDIS_KEY_PREFIX: str = ""
    REDIS_STREAM_CACHE_TTL: int = 10800  # 3 hours in seconds

    # Auth - Google OAuth
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/v1/auth/google/callback"

    # Auth - JWT
    JWT_SECRET_KEY: str = DEFAULT_JWT_SECRET
    # Signs the Starlette session cookie (OAuth state). Kept separate from the
    # JWT secret so rotating one does not invalidate the other.
    SESSION_SECRET_KEY: str = DEFAULT_SESSION_SECRET
    OAUTH_CODE_TTL_SECONDS: int = 60
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Auth - root admin / super admin
    # If set, this email is granted the admin role on startup (idempotent),
    # and the deploy script also ensures it after every deploy. The owner of
    # this email is the super admin: the only account allowed to change other
    # admin accounts (promote/demote/deactivate). Used to bootstrap the first
    # admin without an existing admin in the system.
    ROOT_ADMIN_EMAIL: str = ""

    # Frontend
    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_URL: str = "http://localhost:8000"

    # Service tunables
    ARTIST_SEARCH_LIMIT: int = 6
    ARTIST_CHANNEL_SONG_LIMIT: int = 20
    ARTIST_FEATURED_SECTION_LIMIT: int = 20
    ARTIST_REGISTRATION_THRESHOLD: int = 3
    ARTIST_TOP_SONGS_LIMIT: int = 20
    ARTIST_RECENT_SONGS_LIMIT: int = 10
    ARTIST_CHANNEL_PLAYLIST_LIMIT: int = 12
    ARTIST_PLAYLIST_SONGS_LIMIT: int = 30
    ARTIST_UPLOADS_LIMIT: int = 50
    ARTIST_IMPORT_MAX_WORKERS: int = 6
    ARTIST_SUGGESTIONS_TOP_ARTISTS: int = 5
    ARTIST_SUGGESTIONS_MAX: int = 100
    ARTIST_SUGGESTIONS_TTL_SECONDS: int = 12 * 60 * 60
    ARTIST_SUGGESTIONS_RETRY_SECONDS: int = 15 * 60
    ARTIST_CHANNEL_CACHE_TTL_SECONDS: int = 6 * 60 * 60
    SIMILAR_SONGS_LIMIT: int = 6
    USER_SEARCH_LIMIT_DEFAULT: int = 10
    USER_SEARCH_LIMIT_MAX: int = 20
    STATS_CACHE_TTL_SECONDS: int = 30 * 60
    LYRICS_CACHE_TTL_SECONDS: int = 60 * 60 * 24 * 7
    LYRICS_MISS_TTL_SECONDS: int = 60 * 60
    LRCLIB_URL: str = "https://lrclib.net/api/get"
    SEARCH_CACHE_TTL_SECONDS: int = 24 * 60 * 60

    # YouTube Music discovery
    YT_MUSIC_TIMEOUT_SECONDS: int = 12
    YT_MUSIC_TTL_SECONDS: int = 24 * 60 * 60
    YT_MUSIC_CATALOG_CATEGORY_LIMIT: int = 8

    # Canonical recording metadata enrichment
    MUSICBRAINZ_MIN_MATCH_SCORE: int = 95
    MUSICBRAINZ_DURATION_TOLERANCE_SECONDS: int = 5
    RECORDING_ENRICHMENT_REFRESH_SECONDS: int = 300
    RECORDING_ENRICHMENT_BATCH_SIZE: int = 100
    RECORDING_ENRICHMENT_JOBS_PER_CYCLE: int = 25
    RECORDING_ENRICHMENT_MAX_ATTEMPTS: int = 5
    RECORDING_ENRICHMENT_RETRY_BASE_SECONDS: int = 300
    RECORDING_ENRICHMENT_RETRY_MAX_SECONDS: int = 86400

    # Canonical release metadata enrichment
    RELEASE_ENRICHMENT_REFRESH_SECONDS: int = 300
    RELEASE_ENRICHMENT_BATCH_SIZE: int = 100
    RELEASE_ENRICHMENT_JOBS_PER_CYCLE: int = 10
    RELEASE_ENRICHMENT_MAX_ATTEMPTS: int = 5
    RELEASE_ENRICHMENT_RETRY_BASE_SECONDS: int = 300
    RELEASE_ENRICHMENT_RETRY_MAX_SECONDS: int = 86400

    # Genre resolution (MusicBrainz)
    GENRES_CACHE_TTL_SECONDS: int = 30 * 24 * 60 * 60
    STATS_GENRES_MAX_ARTISTS: int = 40
    GENRE_RESOLUTION_REFRESH_SECONDS: int = 300

    # Cache invalidation anti-abuse
    CACHE_INVALIDATE_LIMIT: int = 10
    CACHE_INVALIDATE_WINDOW_SECONDS: int = 60 * 60
    CACHE_INVALIDATE_COOLDOWN_SECONDS: int = 60 * 60

    # Followed-artist release detection
    RELEASES_RECENCY_DAYS: int = 90
    RELEASES_PAGE_SIZE_DEFAULT: int = 24
    RELEASES_PAGE_SIZE_MAX: int = 100
    NOTIFICATIONS_REFRESH_SECONDS: int = 6 * 60 * 60
    NOTIFICATIONS_ARTIST_REFRESH_TTL_SECONDS: int = 24 * 60 * 60

    # Email notifications - disabled unless ENABLED + credentials set
    EMAIL_NOTIFICATIONS_ENABLED: bool = False
    EMAIL_HOST: str = ""
    EMAIL_PORT: int = 587
    EMAIL_USERNAME: str = ""
    EMAIL_PASSWORD: str = ""
    EMAIL_FROM: str = ""
    EMAIL_USE_TLS: bool = True

    # FCM (Firebase) push notifications - disabled unless ENABLED + config set
    FCM_NOTIFICATIONS_ENABLED: bool = False
    FCM_CREDENTIALS_FILE: str = ""

    # Bug reporter - disabled unless ENABLED
    ENABLE_BUGREPORTER: bool = True
    BUG_REPORTS_DIR: str = "bug_reports"
    BUG_REPORT_SCREENSHOT_MAX_MB: int = 10

    @property
    def media_path(self) -> Path:
        """Filesystem path of the media root directory.

        This is a real filesystem location (absolute inside the container), so
        it must not be used to build URLs. URLs use ``MEDIA_URL_PREFIX``.
        """
        return Path(self.MEDIA_DIR)

    @property
    def avatars_dir_path(self) -> Path:
        """Filesystem path of the avatars directory, implicitly under the media root."""
        return self.media_path / self.AVATARS_DIR

    @property
    def avatars_url_prefix(self) -> str:
        """URL prefix for avatars, implicitly under the /media mount."""
        return f"{self.MEDIA_URL_PREFIX}/{self.AVATARS_DIR}"

    @property
    def bug_reports_dir_path(self) -> Path:
        """Filesystem path of the bug report screenshots dir, under the media root."""
        return self.media_path / self.BUG_REPORTS_DIR

    @property
    def bug_reports_url_prefix(self) -> str:
        """URL prefix for bug report screenshots, under the /media mount."""
        return f"{self.MEDIA_URL_PREFIX}/{self.BUG_REPORTS_DIR}"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @model_validator(mode="after")
    def _reject_insecure_production(self) -> Self:
        """Fail fast when production runs with development defaults."""
        if not self.is_production:
            return self
        problems: list[str] = []
        if self.JWT_SECRET_KEY == DEFAULT_JWT_SECRET:
            problems.append("JWT_SECRET_KEY uses the development default")
        if self.SESSION_SECRET_KEY == DEFAULT_SESSION_SECRET:
            problems.append("SESSION_SECRET_KEY uses the development default")
        if self.SESSION_SECRET_KEY == self.JWT_SECRET_KEY:
            problems.append("SESSION_SECRET_KEY must differ from JWT_SECRET_KEY")
        if "*" in self.BACKEND_CORS_ORIGINS:
            problems.append(
                "BACKEND_CORS_ORIGINS must not contain '*' (credentials are allowed)"
            )
        if problems:
            raise InsecureSettingsError(
                "Refusing to start in production: " + "; ".join(problems)
            )
        return self

    model_config = {
        "case_sensitive": True,
        "env_file": ".env",
        "extra": "ignore",
    }


settings = Settings()


def resolve_avatar_url(url: str | None) -> str | None:
    """Resolve a relative avatar URL to an absolute one using BACKEND_URL."""
    if url and url.startswith("/"):
        return f"{settings.BACKEND_URL.rstrip('/')}{url}"
    return url


def ensure_data_dirs() -> None:
    """Create the configured data directories (called at process startup)."""
    for path in (
        Path(settings.DOWNLOADS_DIR),
        Path(settings.CACHE_DIR),
        settings.media_path,
        settings.avatars_dir_path,
        settings.bug_reports_dir_path,
        Path(settings.LOGS_DIR),
    ):
        path.mkdir(parents=True, exist_ok=True)

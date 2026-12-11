"""Application factory. No business logic lives here."""

from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager
from typing import TYPE_CHECKING

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from app.admin_panel import setup_admin
from app.api.router import api_router
from app.core.config import ensure_data_dirs, settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import setup_logging

# Register every ORM model before any query runs. Models reference each other
# by name (relationship("PlaylistModel")), which only resolves once the target
# module is imported; each process entry point must do this explicitly.
from app.db import registry  # noqa: F401
from app.db.session import engine
from app.features.admin.roles import bootstrap_root_admin
from app.features.health.router import router as health_router

if TYPE_CHECKING:
    from collections.abc import AsyncGenerator

logger = logging.getLogger(__name__)


def run_migrations() -> None:
    """Upgrade the schema to head. Only the API process runs migrations."""
    from alembic.config import Config  # noqa: PLC0415

    from alembic import command  # noqa: PLC0415

    command.upgrade(Config("alembic.ini"), "head")
    # alembic's env.py calls logging.fileConfig(), which resets the logging
    # tree. Re-apply our handlers so app logs stay visible.
    setup_logging()


async def _warm_oauth_metadata() -> None:
    """Prefetch Google's OpenID metadata so the first login is fast."""
    from app.features.auth.oauth import oauth  # noqa: PLC0415 - optional, lazy

    try:
        await oauth.google.load_server_metadata()
    except Exception:  # boundary: optional warm-up, metadata is fetched lazily later
        logger.info("Could not prefetch Google OpenID metadata", exc_info=True)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    run_migrations()
    bootstrap_root_admin()
    await _warm_oauth_metadata()

    stop = threading.Event()
    if settings.WORKERS_IN_PROCESS:
        # Dev convenience only: production runs `python -m app.workers`.
        from app.workers.runner import start_worker_threads  # noqa: PLC0415

        start_worker_threads(stop)
    try:
        yield
    finally:
        stop.set()


def create_app() -> FastAPI:
    setup_logging()
    ensure_data_dirs()

    application = FastAPI(
        title=settings.PROJECT_NAME,
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        debug=settings.DEBUG,
        lifespan=lifespan,
    )
    register_exception_handlers(application)

    if settings.BACKEND_CORS_ORIGINS:
        application.add_middleware(
            CORSMiddleware,
            allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
            expose_headers=["X-Cache-Status"],
        )

    # SameSite=None is required so the OAuth state cookie survives the
    # cross-site top-level navigation from Google back to /google/callback.
    application.add_middleware(
        SessionMiddleware,
        secret_key=settings.SESSION_SECRET_KEY,
        same_site="none",
        https_only=True,
    )

    setup_admin(application, engine)

    # Serve media (avatars, bug report screenshots) under MEDIA_URL_PREFIX.
    application.mount(
        settings.MEDIA_URL_PREFIX,
        StaticFiles(directory=str(settings.media_path)),
        name="media",
    )

    application.include_router(health_router, prefix=settings.API_V1_STR)
    application.include_router(api_router, prefix=settings.API_V1_STR)
    return application


app = create_app()

"""Periodic re-sync of followed artists' releases plus user notifications."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from sqlalchemy.exc import SQLAlchemyError

from app.db.session import SessionLocal
from app.features.releases.service import ReleaseService
from app.features.users.repository import UserRepository

if TYPE_CHECKING:
    from collections.abc import Callable

    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

USER_PAGE_SIZE = 200


def run_once(session_factory: Callable[[], Session] = SessionLocal) -> bool:
    """Refresh releases, then notify users one page at a time."""
    with session_factory() as db:
        ReleaseService(db).refresh_followed_artists()

    last_id = ""
    while True:
        with session_factory() as db:
            users = UserRepository(db).active_page(
                after_id=last_id, limit=USER_PAGE_SIZE
            )
            if not users:
                return False
            service = ReleaseService(db)
            for user in users:
                try:
                    service.notify_new_releases(user=user)
                    db.commit()
                except SQLAlchemyError:
                    db.rollback()
                    logger.warning(
                        "Release notification failed for user %s",
                        user.id,
                        exc_info=True,
                    )
            last_id = users[-1].id

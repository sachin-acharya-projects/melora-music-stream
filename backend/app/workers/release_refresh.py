"""Periodic re-sync of followed artists' releases plus user notifications."""

from __future__ import annotations

import logging

from sqlalchemy.exc import SQLAlchemyError

from app.db.session import SessionLocal
from app.features.releases.service import ReleaseService
from app.features.users.models import UserModel

logger = logging.getLogger(__name__)

USER_PAGE_SIZE = 200


def run_once() -> bool:
    """Refresh releases, then notify users page by page (never all at once)."""
    with SessionLocal() as db:
        ReleaseService(db).refresh_followed_artists()

    last_id = ""
    while True:
        with SessionLocal() as db:
            users = (
                db.query(UserModel)
                .filter(UserModel.is_active.is_(True), UserModel.id > last_id)
                .order_by(UserModel.id)
                .limit(USER_PAGE_SIZE)
                .all()
            )
            if not users:
                return False
            for user in users:
                try:
                    ReleaseService(db).notify_new_releases(user=user)
                except SQLAlchemyError:
                    db.rollback()
                    logger.warning(
                        "Release notification failed for user %s",
                        user.id,
                        exc_info=True,
                    )
            last_id = users[-1].id

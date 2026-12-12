"""Playback state persistence: the only place playback queries run."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.features.playback_state.models import PlaybackStateModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class PlaybackStateRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_for_user(self, user_id: str) -> PlaybackStateModel | None:
        return (
            self.db.query(PlaybackStateModel)
            .filter(PlaybackStateModel.user_id == user_id)
            .first()
        )

    def add(self, state: PlaybackStateModel) -> None:
        self.db.add(state)

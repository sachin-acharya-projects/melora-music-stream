"""Playlist share-link persistence."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.features.playlist_sharing.models import PlaylistShareModel

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class PlaylistShareRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_token(self, token: str) -> PlaylistShareModel | None:
        return (
            self.db.query(PlaylistShareModel)
            .filter(PlaylistShareModel.token == token)
            .first()
        )

    def list_for_playlist(self, playlist_id: str) -> list[PlaylistShareModel]:
        return (
            self.db.query(PlaylistShareModel)
            .filter(PlaylistShareModel.playlist_id == playlist_id)
            .all()
        )

    def add(self, share: PlaylistShareModel) -> None:
        self.db.add(share)

    def delete(self, share: PlaylistShareModel) -> None:
        self.db.delete(share)

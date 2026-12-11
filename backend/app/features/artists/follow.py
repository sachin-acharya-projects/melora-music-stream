"""Following and unfollowing artists."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.features.artists.catalog import ArtistNotFoundError
from app.features.artists.repository import ArtistRepository
from app.features.artists.schemas import FollowState

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.features.users.models import UserModel


class ArtistFollowService:
    def __init__(
        self, db: Session, *, repository: ArtistRepository | None = None
    ) -> None:
        self.db = db
        self.artists = repository or ArtistRepository(db)

    def toggle_follow(self, *, artist_id: str, user: UserModel) -> FollowState:
        db_artist = self.artists.get(artist_id)
        if db_artist is None:
            raise ArtistNotFoundError

        is_following = user in db_artist.followers
        if is_following:
            db_artist.followers.remove(user)
            db_artist.follower_count = max(0, (db_artist.follower_count or 0) - 1)
        else:
            db_artist.followers.append(user)
            db_artist.follower_count = (db_artist.follower_count or 0) + 1
        self.db.commit()
        return FollowState(
            is_following=not is_following, follower_count=db_artist.follower_count
        )

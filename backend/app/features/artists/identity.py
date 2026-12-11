"""MusicBrainz identity enrichment for artists.

Enrichment is network-bound, so it never runs in the request path: the artist
detail route schedules :func:`enrich_artist_in_background`, and the enriched
fields show up on the next load.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.exceptions import DomainError
from app.db.session import SessionLocal
from app.features.artists.catalog import ArtistNotFoundError, serialize_artist
from app.features.artists.enrichment import ArtistEnricher
from app.features.artists.models import ArtistIdentityModel, ArtistModel
from app.features.artists.repository import ArtistRepository

if TYPE_CHECKING:
    from collections.abc import Callable

    from sqlalchemy.orm import Session

    from app.features.artists.schemas import ArtistOut

logger = logging.getLogger(__name__)


class ArtistIdentityService:
    def __init__(
        self,
        db: Session,
        *,
        repository: ArtistRepository | None = None,
        enricher: type[ArtistEnricher] = ArtistEnricher,
    ) -> None:
        self.db = db
        self.artists = repository or ArtistRepository(db)
        self.enricher = enricher

    def _claim_identity(
        self, artist: ArtistModel, *, provider: str, external_id: str
    ) -> bool:
        """Attach ``provider:external_id`` to ``artist`` unless another artist owns it.

        The insert runs in a SAVEPOINT so a concurrent enrichment that claims
        the same identity first (unique constraint) only rolls back this one
        insert, not the whole enrichment transaction.
        """
        existing = self.artists.get_identity(provider, external_id)
        if existing is not None:
            if existing.artist_id != artist.id:
                logger.warning(
                    "Skipping conflicting %s identity %s for artist %s",
                    provider,
                    external_id,
                    artist.id,
                )
                return False
            return True
        try:
            self.artists.insert_identity_savepoint(
                ArtistIdentityModel(
                    artist_id=artist.id,
                    provider=provider,
                    external_id=external_id,
                    is_primary=True,
                )
            )
        except IntegrityError:
            logger.warning(
                "%s identity %s was claimed concurrently; skipping for artist %s",
                provider,
                external_id,
                artist.id,
            )
            return False
        return True

    def enrich_artist(self, artist_id: str) -> ArtistOut:
        """Merge MusicBrainz identity/genres into the artist (once)."""
        db_artist = self.artists.get(artist_id)
        if db_artist is None:
            raise ArtistNotFoundError
        if db_artist.enriched_at is not None:
            return serialize_artist(db_artist, current_user_id=None)

        fields = self.enricher.enrich(db_artist.name)
        if fields is None:
            db_artist.enriched_at = datetime.now(UTC)
            self.db.commit()
            return serialize_artist(db_artist, current_user_id=None)

        for key, value in fields.items():
            if key == "external_ids":
                current_ids = dict(db_artist.external_ids or {})
                for legacy_key, external_id in value.items():
                    if not external_id:
                        continue
                    provider = legacy_key.removesuffix("_id")
                    if not self._claim_identity(
                        db_artist, provider=provider, external_id=str(external_id)
                    ):
                        continue
                    current_ids[legacy_key] = str(external_id)
                db_artist.external_ids = current_ids
            elif key == "identity":
                db_artist.entity_type = value.get("entity_type", "unknown")
                db_artist.identity_status = value.get("status", "unverified")
                db_artist.identity_confidence = value.get("confidence")
                db_artist.identity_source = value.get("source")
            else:
                setattr(db_artist, key, value)
        db_artist.enriched_at = datetime.now(UTC)
        self.db.commit()
        return serialize_artist(db_artist, current_user_id=None)


def enrich_artist_in_background(
    artist_id: str, *, session_factory: Callable[[], Session] | None = None
) -> None:
    """Enrich an artist after the HTTP response, in its own DB session."""
    db = (session_factory or SessionLocal)()
    try:
        db_artist = ArtistRepository(db).get(artist_id)
        if db_artist is None or db_artist.enriched_at is not None:
            return
        ArtistIdentityService(db).enrich_artist(artist_id)
    except (SQLAlchemyError, DomainError):
        db.rollback()
        logger.warning(
            "Background enrichment failed for artist %s", artist_id, exc_info=True
        )
    finally:
        db.close()

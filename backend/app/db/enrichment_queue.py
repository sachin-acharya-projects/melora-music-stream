"""Shared machinery for the MusicBrainz enrichment job queues.

Job states: ``pending`` (due at ``available_at``), ``processing`` (leased),
``completed``, ``conflict`` (the provider identity already belongs to another
row; parked for review, never retried automatically) and ``failed`` (retries
exhausted). A clean no-match is not a failure: it goes back to ``pending`` for
a slow recheck, because MusicBrainz coverage improves over time.

A concrete queue supplies only what differs: which rows are candidates, how
one row is enriched, its retry policy and its messages.
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any, ClassVar, Literal

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.db import job_queue
from app.db.job_queue import Lease
from app.integrations.musicbrainz.client import MusicBrainzError

if TYPE_CHECKING:
    from sqlalchemy.orm import Session

    from app.db.job_queue import RetryPolicy

logger = logging.getLogger(__name__)

# Errors that mean "try again later" (provider/network/database/bad payload).
RETRYABLE_ERRORS = (MusicBrainzError, SQLAlchemyError, ValueError, TypeError)


@dataclass(frozen=True)
class EnrichmentOutcome:
    status: Literal["matched", "conflict", "no_match"]
    detail: str | None = None


class EnrichmentQueue(ABC):
    """Idempotent enqueue/claim/retry operations for one enrichment target."""

    job_model: ClassVar[type[Any]]
    target_model: ClassVar[type[Any]]
    # Job column holding the target row's id (e.g. "song_id").
    target_column: ClassVar[str]
    # For log lines: "<label> failed for <target_noun> <id>".
    label: ClassVar[str]
    target_noun: ClassVar[str]
    conflict_error: ClassVar[str]
    no_match_error: ClassVar[str]

    @abstractmethod
    def candidate_ids(self, db: Session, limit: int) -> list[str]:
        """Ids of rows that need enrichment and have no job yet, newest first.

        Must exclude already-queued rows in SQL *before* the limit, or a page
        of finished rows can starve older ones forever.
        """

    @abstractmethod
    def enrich(self, db: Session, target: Any) -> EnrichmentOutcome:  # noqa: ANN401
        """Enrich one row (and commit). Raise a RETRYABLE_ERRORS error to retry."""

    @abstractmethod
    def retry_policy(self) -> RetryPolicy:
        """Read at call time so settings changes apply."""

    def enqueue_candidates(self, db: Session, *, limit: int = 100) -> int:
        queued = 0
        now = datetime.now(UTC)
        for target_id in self.candidate_ids(db, limit):
            try:
                # Concurrent workers can enqueue the same row. A savepoint
                # keeps the batch transaction usable on conflict.
                with db.begin_nested():
                    db.add(
                        self.job_model(
                            **{self.target_column: target_id},
                            status="pending",
                            attempts=0,
                            available_at=now,
                        )
                    )
                    db.flush()
                queued += 1
            except IntegrityError:
                continue
        if queued:
            db.commit()
        return queued

    def process_one(self, db: Session) -> bool:
        """Process one due job. Returns False when the queue has nothing due."""
        now = datetime.now(UTC)
        lease = job_queue.claim_next(
            db, self.job_model, getattr(self.job_model, self.target_column), now
        )
        if lease is None:
            return False
        if isinstance(lease, Lease):
            self._run(db, lease, now)
        return True

    def _run(self, db: Session, lease: Lease, now: datetime) -> None:
        model = self.job_model
        target = db.get(self.target_model, lease.target_id)
        if target is None:
            job_queue.delete_job(db, model, lease.job_id)
            return
        try:
            outcome = self.enrich(db, target)
        except RETRYABLE_ERRORS as exc:
            db.rollback()
            job_queue.record_failure(
                db, model, lease, now=now, exc=exc, policy=self.retry_policy()
            )
            logger.warning(
                "%s failed for %s %s",
                self.label,
                self.target_noun,
                lease.target_id,
                exc_info=True,
            )
            return

        if outcome.status == "matched":
            job_queue.finish(db, model, lease, status="completed")
        elif outcome.status == "conflict":
            # Retrying cannot resolve an identity owned by another row.
            job_queue.finish(
                db,
                model,
                lease,
                status="conflict",
                error=outcome.detail or self.conflict_error,
            )
        else:
            job_queue.finish(
                db,
                model,
                lease,
                status="pending",
                error=self.no_match_error,
                available_at=now + job_queue.NO_MATCH_RECHECK,
            )

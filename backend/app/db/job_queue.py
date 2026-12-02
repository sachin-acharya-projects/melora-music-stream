"""Lease/claim/retry mechanics shared by the database-backed job queues.

A job row has ``status``, ``attempts``, ``available_at``, ``locked_at`` and
``last_error``. Claiming is a conditional UPDATE, so several worker processes
can poll the same table safely.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any, Protocol, cast

from sqlalchemy import update

if TYPE_CHECKING:
    from sqlalchemy.engine import CursorResult
    from sqlalchemy.orm import InstrumentedAttribute, Session

STALE_LEASE = timedelta(minutes=15)
NO_MATCH_RECHECK = timedelta(days=30)


class JobModel(Protocol):
    id: Any
    status: Any
    attempts: Any
    available_at: Any
    locked_at: Any
    last_error: Any
    created_at: Any


@dataclass(frozen=True)
class RetryPolicy:
    max_attempts: int
    base_seconds: int
    max_seconds: int

    def delay(self, attempts: int) -> timedelta:
        return timedelta(
            seconds=min(self.max_seconds, self.base_seconds * (2 ** (attempts - 1)))
        )


@dataclass(frozen=True)
class Lease:
    job_id: str
    target_id: str
    attempts: int


CONTENDED = object()


def claim_next(
    db: Session,
    model: type[JobModel],
    target: InstrumentedAttribute[str],
    now: datetime,
) -> Lease | object | None:
    """Lease the next due job.

    Returns a :class:`Lease`, ``None`` when nothing is due, or ``CONTENDED``
    when another worker claimed the job first (the caller should just retry).
    """
    # Recover leases abandoned by a crashed process/container.
    db.execute(
        update(model)
        .where(model.status == "processing", model.locked_at < now - STALE_LEASE)
        .values(status="pending", locked_at=None, available_at=now)
    )
    db.commit()

    row = (
        db.query(model.id, target, model.attempts)
        .filter(model.status == "pending", model.available_at <= now)
        .order_by(model.available_at, model.created_at)
        .first()
    )
    if row is None:
        return None
    job_id, target_id, attempts = row
    result = cast(
        "CursorResult[Any]",
        db.execute(
            update(model)
            .where(model.id == job_id, model.status == "pending")
            .values(status="processing", locked_at=now)
        ),
    )
    if result.rowcount != 1:
        db.rollback()
        return CONTENDED
    db.commit()
    return Lease(job_id=job_id, target_id=target_id, attempts=attempts + 1)


def finish(
    db: Session,
    model: type[JobModel],
    lease: Lease,
    *,
    status: str,
    error: str | None = None,
    available_at: datetime | None = None,
) -> None:
    job = db.get(model, lease.job_id)
    if job is None:
        return
    job.attempts = lease.attempts
    job.locked_at = None
    job.status = status
    job.last_error = error
    if available_at is not None:
        job.available_at = available_at
    db.commit()


def record_failure(
    db: Session,
    model: type[JobModel],
    lease: Lease,
    *,
    now: datetime,
    exc: Exception,
    policy: RetryPolicy,
) -> None:
    """Schedule an exponential-backoff retry, or fail after the last attempt."""
    error = f"{type(exc).__name__}: {exc}"[:1000]
    if lease.attempts >= policy.max_attempts:
        finish(db, model, lease, status="failed", error=error)
    else:
        finish(
            db,
            model,
            lease,
            status="pending",
            error=error,
            available_at=now + policy.delay(lease.attempts),
        )


def delete_job(db: Session, model: type[JobModel], job_id: str) -> None:
    job = db.get(model, job_id)
    if job is not None:
        db.delete(job)
        db.commit()

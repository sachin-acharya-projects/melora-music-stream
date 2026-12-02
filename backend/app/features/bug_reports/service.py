"""User bug reports: submission (with optional screenshot) and admin triage."""

from __future__ import annotations

import json
import logging
import uuid
from datetime import UTC, datetime
from typing import IO, TYPE_CHECKING, Any

from app.core.config import settings
from app.core.exceptions import BadRequestError, NotFoundError, PayloadTooLargeError
from app.core.pagination import page_offset
from app.features.bug_reports.models import BugReportModel, BugReportStatus
from app.features.bug_reports.repository import BugReportRepository
from app.features.bug_reports.schemas import BugReportPage, BugReportResponse
from app.features.notifications.service import NotificationService

if TYPE_CHECKING:
    from pathlib import Path

    from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

ALLOWED_SCREENSHOT_TYPES = frozenset({"image/png", "image/jpeg", "image/webp"})
CHUNK_SIZE = 1024 * 1024


class BugReportNotFoundError(NotFoundError):
    default_detail = "Bug report not found"


class ScreenshotTooLargeError(PayloadTooLargeError):
    def __init__(self) -> None:
        super().__init__(
            f"Screenshot exceeds the {settings.BUG_REPORT_SCREENSHOT_MAX_MB} MB limit"
        )


class ScreenshotTypeError(BadRequestError):
    default_detail = "Screenshot must be a PNG, JPEG or WebP image"


def parse_network_context(raw: str | None) -> dict[str, Any] | None:
    """The client's network context if it is a JSON object, else None."""
    if not raw:
        return None
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        logger.warning("Ignoring invalid network_context JSON in bug report")
        return None
    if not isinstance(parsed, dict):
        logger.warning("Ignoring non-object network_context in bug report")
        return None
    return parsed


def _screenshot_limit() -> int:
    return settings.BUG_REPORT_SCREENSHOT_MAX_MB * 1024 * 1024


def _ensure_within_limit(stream: IO[bytes]) -> None:
    """Consume at most limit + 1 bytes; raise if the stream is larger."""
    limit, seen = _screenshot_limit(), 0
    while chunk := stream.read(CHUNK_SIZE):
        seen += len(chunk)
        if seen > limit:
            raise ScreenshotTooLargeError


def _copy_within_limit(stream: IO[bytes], path: Path) -> int:
    """Stream ``stream`` into ``path`` chunk by chunk; returns bytes written.

    Removes the partial file and raises if the size limit is exceeded, so an
    oversized upload is never buffered in memory or left on disk.
    """
    limit, written = _screenshot_limit(), 0
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as out:
        while chunk := stream.read(CHUNK_SIZE):
            written += len(chunk)
            if written > limit:
                break
            out.write(chunk)
    if written > limit:
        path.unlink(missing_ok=True)
        raise ScreenshotTooLargeError
    return written


class BugReportService:
    """Create, list and manage user bug reports."""

    def __init__(
        self,
        db: Session,
        *,
        repository: BugReportRepository | None = None,
        notifications: NotificationService | None = None,
    ) -> None:
        self.db = db
        self.reports = repository or BugReportRepository(db)
        self.notifications = notifications or NotificationService(db)

    # -- users --------------------------------------------------------------
    def submit(
        self,
        *,
        user_id: str,
        title: str,
        description: str | None,
        severity: str,
        screenshot: IO[bytes] | None = None,
        screenshot_content_type: str | None = None,
        network_context: str | None = None,
    ) -> BugReportResponse:
        """Validate and store a report, then notify every admin."""
        screenshot_url = None
        if screenshot is not None:
            screenshot_url = self._save_screenshot(screenshot, screenshot_content_type)

        report = BugReportModel(
            user_id=user_id,
            title=title,
            description=description or None,
            severity=severity,
            status=BugReportStatus.PENDING,
            screenshot_url=screenshot_url,
            network_context=parse_network_context(network_context),
        )
        self.reports.add(report)
        self.db.commit()
        self.db.refresh(report)
        self._notify_admins(report)
        return BugReportResponse.model_validate(report)

    def list_for_user(self, *, user_id: str) -> list[BugReportResponse]:
        return [
            BugReportResponse.model_validate(row)
            for row in self.reports.list_for_user(user_id)
        ]

    def get_for_user(self, *, report_id: str, user_id: str) -> BugReportResponse:
        report = self.reports.get_for_user(report_id, user_id)
        if report is None:
            raise BugReportNotFoundError
        return BugReportResponse.model_validate(report)

    # -- admins -------------------------------------------------------------
    def list_all(
        self, *, status: str | None, severity: str | None, page: int, page_size: int
    ) -> BugReportPage:
        total, rows = self.reports.page(
            status=status,
            severity=severity,
            offset=page_offset(page, page_size),
            limit=page_size,
        )
        return BugReportPage(
            items=[BugReportResponse.model_validate(row) for row in rows],
            total=total,
            page=page,
            page_size=page_size,
        )

    def set_status(self, *, report_id: str, status: str) -> BugReportResponse:
        report = self.reports.get(report_id)
        if report is None:
            raise BugReportNotFoundError
        report.status = status
        report.resolved_at = (
            datetime.now(UTC) if status == BugReportStatus.RESOLVED else None
        )
        self.db.commit()
        self.db.refresh(report)
        return BugReportResponse.model_validate(report)

    def delete(self, *, report_id: str) -> None:
        report = self.reports.get(report_id)
        if report is None:
            raise BugReportNotFoundError
        self.reports.delete(report)
        self.db.commit()

    # -- internals ----------------------------------------------------------
    def _save_screenshot(
        self, stream: IO[bytes], content_type: str | None
    ) -> str | None:
        """Persist a screenshot under the media root; return its public URL.

        The size limit is checked before the content type (413 wins over 400),
        and an empty upload stores nothing.
        """
        if content_type not in ALLOWED_SCREENSHOT_TYPES:
            _ensure_within_limit(stream)
            raise ScreenshotTypeError

        filename = f"{uuid.uuid4()}.png"
        path = settings.bug_reports_dir_path / filename
        if _copy_within_limit(stream, path) == 0:
            path.unlink(missing_ok=True)
            return None
        return f"{settings.bug_reports_url_prefix}/{filename}"

    def _notify_admins(self, report: BugReportModel) -> None:
        """In-app (+ email when enabled) notification to every admin.

        ``NotificationService.dispatch`` contains per-channel failures, so a
        broken channel never fails the submission.
        """
        for admin in self.reports.admins():
            self.notifications.dispatch(
                user=admin,
                event_type="bug_report",
                title="New bug report",
                message=f"[{report.severity.upper()}] {report.title}",
                data={"bug_report_id": report.id, "severity": report.severity},
            )

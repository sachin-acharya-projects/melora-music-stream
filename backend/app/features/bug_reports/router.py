"""Bug report endpoints.

The wire contract these implement (multipart POST + JSON GETs under /bugs) is
defined by the @sachin-acharya-projects/bug-reporter package; the admin
surface (/admin/bugs) is Melora-specific.

Routes are plain ``def``: the screenshot is streamed to disk and the DB is
written synchronously, so they run in the threadpool, off the event loop.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.api.deps import CurrentUser, SessionDep, require_admin
from app.features.bug_reports.models import BugReportSeverity
from app.features.bug_reports.schemas import (
    BugReportDeleted,
    BugReportPage,
    BugReportResponse,
    BugReportUpdate,
)
from app.features.bug_reports.service import BugReportService

router = APIRouter()
admin_router = APIRouter()


def get_bug_report_service(db: SessionDep) -> BugReportService:
    return BugReportService(db)


BugReportServiceDep = Annotated[BugReportService, Depends(get_bug_report_service)]
AdminOnly = Annotated[None, Depends(require_admin)]


@router.post("")
def create_bug_report(
    service: BugReportServiceDep,
    user: CurrentUser,
    title: Annotated[str, Form(min_length=3, max_length=200)],
    severity: Annotated[BugReportSeverity, Form()] = BugReportSeverity.LOW,
    description: Annotated[str | None, Form(max_length=5000)] = None,
    screenshot: Annotated[UploadFile | None, File()] = None,
    network_context: Annotated[str | None, Form(max_length=100_000)] = None,
) -> BugReportResponse:
    """Submit a new bug report (optionally with an annotated screenshot)."""
    return service.submit(
        user_id=user.id,
        title=title,
        description=description,
        severity=severity.value,
        screenshot=screenshot.file if screenshot is not None else None,
        screenshot_content_type=screenshot.content_type if screenshot else None,
        network_context=network_context,
    )


@router.get("")
def list_my_bug_reports(
    service: BugReportServiceDep, user: CurrentUser
) -> list[BugReportResponse]:
    """List the current user's own bug reports."""
    return service.list_for_user(user_id=user.id)


@router.get("/{report_id}")
def get_bug_report(
    report_id: str, service: BugReportServiceDep, user: CurrentUser
) -> BugReportResponse:
    """Fetch one of the current user's bug reports."""
    return service.get_for_user(report_id=report_id, user_id=user.id)


@admin_router.get("")
def list_bug_reports(
    service: BugReportServiceDep,
    _: AdminOnly,
    status: Annotated[
        str | None, Query(pattern="^(pending|in_progress|resolved)$")
    ] = None,
    severity: Annotated[
        str | None, Query(pattern="^(low|medium|high|critical)$")
    ] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=500)] = 50,
) -> BugReportPage:
    """All bug reports, optionally filtered by status and severity."""
    return service.list_all(
        status=status, severity=severity, page=page, page_size=page_size
    )


@admin_router.patch("/{report_id}")
def update_bug_report_status(
    report_id: str,
    update: BugReportUpdate,
    service: BugReportServiceDep,
    _: AdminOnly,
) -> BugReportResponse:
    """Move a report through its status lifecycle (pending/in_progress/resolved)."""
    return service.set_status(report_id=report_id, status=update.status.value)


@admin_router.delete("/{report_id}")
def delete_bug_report(
    report_id: str, service: BugReportServiceDep, _: AdminOnly
) -> BugReportDeleted:
    """Delete a bug report."""
    service.delete(report_id=report_id)
    return BugReportDeleted(id=report_id)

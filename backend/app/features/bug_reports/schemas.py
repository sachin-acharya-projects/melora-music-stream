from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.features.bug_reports.models import BugReportSeverity, BugReportStatus


class BugReportCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    severity: BugReportSeverity = BugReportSeverity.LOW
    network_context: dict[str, Any] | None = None


class BugReportUpdate(BaseModel):
    status: BugReportStatus


class BugReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str | None
    severity: BugReportSeverity
    status: BugReportStatus
    screenshot_url: str | None
    created_at: datetime
    resolved_at: datetime | None
    network_context: dict[str, Any] | None = None


class BugReportPage(BaseModel):
    items: list[BugReportResponse]
    total: int
    page: int
    page_size: int


class BugReportDeleted(BaseModel):
    id: str
    deleted: bool = True

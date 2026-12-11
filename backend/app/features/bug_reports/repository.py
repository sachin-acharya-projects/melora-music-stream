"""Bug report persistence: the only place bug report queries run."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.features.bug_reports.models import BugReportModel
from app.features.users.models import UserModel, UserRole

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


class BugReportRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, report: BugReportModel) -> None:
        self.db.add(report)

    def delete(self, report: BugReportModel) -> None:
        self.db.delete(report)

    def get(self, report_id: str) -> BugReportModel | None:
        return (
            self.db.query(BugReportModel).filter(BugReportModel.id == report_id).first()
        )

    def get_for_user(self, report_id: str, user_id: str) -> BugReportModel | None:
        return (
            self.db.query(BugReportModel)
            .filter(BugReportModel.id == report_id, BugReportModel.user_id == user_id)
            .first()
        )

    def list_for_user(self, user_id: str) -> list[BugReportModel]:
        return (
            self.db.query(BugReportModel)
            .filter(BugReportModel.user_id == user_id)
            .order_by(BugReportModel.created_at.desc())
            .all()
        )

    def page(
        self, *, status: str | None, severity: str | None, offset: int, limit: int
    ) -> tuple[int, list[BugReportModel]]:
        query = self.db.query(BugReportModel)
        if status:
            query = query.filter(BugReportModel.status == status)
        if severity:
            query = query.filter(BugReportModel.severity == severity)
        total = query.count()
        rows = (
            query.order_by(BugReportModel.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        return total, rows

    def admins(self) -> list[UserModel]:
        return self.db.query(UserModel).filter(UserModel.role == UserRole.ADMIN).all()

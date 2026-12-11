"""Liveness/readiness probe used by Docker health checks."""

from typing import Literal

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import SessionDep

router = APIRouter()


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]


@router.get(
    "/health",
    response_model=HealthResponse,
    responses={503: {"model": HealthResponse}},
)
def health(db: SessionDep) -> HealthResponse | JSONResponse:
    """Cheap readiness check: one ``SELECT 1`` against the database."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        return JSONResponse(status_code=503, content={"status": "degraded"})
    return HealthResponse(status="ok")

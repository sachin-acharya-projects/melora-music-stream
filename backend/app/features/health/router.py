"""Liveness/readiness probe used by Docker health checks."""

import logging
from typing import Literal

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import SessionDep

logger = logging.getLogger(__name__)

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
    except SQLAlchemyError as exc:
        # Log why, so a failing deploy health check shows the cause (DB down,
        # auth, DNS...) instead of a bare 503. No traceback: the probe runs
        # every few seconds while the DB is down.
        logger.warning(
            "Health check: database unavailable: %s",
            exc.__class__.__name__ + ": " + str(exc).splitlines()[0],
        )
        return JSONResponse(status_code=503, content={"status": "degraded"})
    return HealthResponse(status="ok")

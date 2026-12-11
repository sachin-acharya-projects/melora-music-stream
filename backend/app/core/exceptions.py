"""Domain exceptions and their HTTP translation.

Services raise :class:`DomainError` subclasses and never import FastAPI. The
handlers registered by :func:`register_exception_handlers` turn them into the
same ``{"detail": ...}`` JSON shape ``HTTPException`` produces, so clients see
no difference.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, ClassVar

from fastapi.responses import JSONResponse

if TYPE_CHECKING:
    from fastapi import FastAPI, Request

logger = logging.getLogger(__name__)

_SERVER_ERROR = 500


class DomainError(Exception):
    """Base class for errors a service reports to its caller."""

    status_code: ClassVar[int] = 400
    default_detail: ClassVar[str] = "Bad request"

    def __init__(
        self, detail: str | None = None, *, headers: dict[str, str] | None = None
    ) -> None:
        self.detail = detail or self.default_detail
        self.headers = headers
        super().__init__(self.detail)


class BadRequestError(DomainError):
    status_code = 400
    default_detail = "Bad request"


class UnauthorizedError(DomainError):
    status_code = 401
    default_detail = "Not authenticated"

    def __init__(
        self, detail: str | None = None, *, headers: dict[str, str] | None = None
    ) -> None:
        super().__init__(detail, headers=headers or {"WWW-Authenticate": "Bearer"})


class ForbiddenError(DomainError):
    status_code = 403
    default_detail = "Forbidden"


class NotFoundError(DomainError):
    status_code = 404
    default_detail = "Not found"


class ConflictError(DomainError):
    status_code = 409
    default_detail = "Conflict"


class PayloadTooLargeError(DomainError):
    status_code = 413
    default_detail = "Payload too large"


class RateLimitedError(DomainError):
    status_code = 429
    default_detail = "Too many requests"


class ServerConfigurationError(DomainError):
    status_code = 500
    default_detail = "Server is not configured for this operation"


class UpstreamError(DomainError):
    """An external provider (YouTube, MusicBrainz...) failed."""

    status_code = 502
    default_detail = "Upstream service failed"


class ServiceUnavailableError(DomainError):
    status_code = 503
    default_detail = "Service unavailable"


async def _domain_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(
        exc, DomainError
    ):  # pragma: no cover - registered for DomainError
        raise exc
    if exc.status_code >= _SERVER_ERROR:
        logger.warning("%s: %s", type(exc).__name__, exc.detail)
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers=exc.headers,
    )


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(DomainError, _domain_error_handler)

"""Request-ID + access-log middleware.

Every request gets an ID (reused from an incoming `X-Request-ID` header if a
proxy already set one). It is bound into structlog's context, so every log
line for this request carries it, and it is returned in the response header.
When a user reports "it failed", you grep one ID and see the whole story.
"""

import time
import uuid
from collections.abc import Awaitable, Callable

import structlog
from fastapi import Request, Response

from app.core.logging import get_logger

log = get_logger("app.access")


async def request_context_middleware(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
    structlog.contextvars.clear_contextvars()
    structlog.contextvars.bind_contextvars(request_id=request_id)

    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        log.exception("request_failed", method=request.method, path=request.url.path)
        raise
    duration_ms = round((time.perf_counter() - start) * 1000, 2)

    response.headers["X-Request-ID"] = request_id
    # Don't spam logs with health-check probes (they fire every few seconds).
    if request.url.path not in {"/health", "/ready"}:
        log.info(
            "request",
            method=request.method,
            path=request.url.path,
            status=response.status_code,
            duration_ms=duration_ms,
        )
    return response

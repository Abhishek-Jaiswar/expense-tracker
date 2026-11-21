"""Health endpoints, used by Docker/Kubernetes/load balancers.

- /health ("liveness"): is the process alive? Never touches dependencies; if
  it fails, the orchestrator restarts the container.
- /ready ("readiness"): can we serve traffic right now (is the DB reachable)?
  If not, the load balancer stops sending traffic, but doesn't restart us.
"""

from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.deps import DbSession
from app.core.logging import get_logger

router = APIRouter(tags=["health"])
log = get_logger(__name__)


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/ready")
async def ready(db: DbSession) -> JSONResponse:
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        log.exception("readiness_check_failed")
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "unavailable", "database": "down"},
        )
    return JSONResponse(content={"status": "ok", "database": "up"})

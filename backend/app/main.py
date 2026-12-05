"""Application entrypoint: `uvicorn app.main:app`.

The "app factory" pattern (create_app) builds a fresh app on demand, which
keeps tests isolated and makes startup wiring explicit in one place.
"""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.middleware import request_context_middleware
from app.api.router import api_router
from app.api.routes import health
from app.core.config import settings
from app.core.errors import AppError, app_error_handler
from app.core.logging import configure_logging, get_logger
from app.db.session import engine

log = get_logger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    """Code before `yield` runs at startup; after `yield`, at shutdown."""
    log.info("startup", environment=settings.environment)
    yield
    await engine.dispose()  # close pooled DB connections cleanly
    log.info("shutdown")


def create_app() -> FastAPI:
    configure_logging()

    is_prod = settings.environment == "production"
    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        lifespan=lifespan,
        # Interactive docs are great in dev, but they map your attack surface for
        # anyone in prod, so they're disabled there.
        docs_url=None if is_prod else "/docs",
        redoc_url=None,
        openapi_url=None if is_prod else "/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
    )
    app.middleware("http")(request_context_middleware)
    app.add_exception_handler(AppError, app_error_handler)

    app.include_router(health.router)
    app.include_router(api_router)
    return app


app = create_app()

"""Aggregates all v1 routers under /api/v1.

Versioning the URL (/api/v1) means a future breaking change can ship as
/api/v2 while old clients keep working.
"""

from fastapi import APIRouter

from app.api.routes import auth, categories, expenses

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(categories.router)
api_router.include_router(expenses.router)

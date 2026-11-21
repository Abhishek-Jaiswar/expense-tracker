"""Async engine + per-request session.

- The *engine* owns a connection pool; create exactly one per process.
- A *session* is a short-lived unit of work; create one per HTTP request and
  close it afterwards. FastAPI's dependency injection (`Depends(get_db)`)
  does this for us: code after `yield` runs once the response is sent.
"""

from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

engine = create_async_engine(
    settings.database_url,
    pool_size=settings.db_pool_size,
    max_overflow=settings.db_max_overflow,
    pool_pre_ping=True,  # detect dead connections (e.g. after a DB restart) before using them
)

SessionLocal = async_sessionmaker(
    engine,
    expire_on_commit=False,  # keep loaded attributes usable after commit (needed in async code)
)


async def get_db() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session

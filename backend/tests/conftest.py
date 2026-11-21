"""Shared pytest fixtures.

`conftest.py` is auto-discovered by pytest; fixtures defined here are
available to every test file without importing them.

Strategy:
  * Point the app at a dedicated TEST database (never your dev data).
  * Once per test session: wipe the schema and run the real Alembic
    migrations. This proves the migrations work, not just the models.
  * After every test: TRUNCATE all tables, so each test starts clean and
    tests can run in any order.
"""

import os

# Must run BEFORE importing anything from `app`, because settings are read at import time.
# Real env vars take precedence over backend/.env, so CI can override these too.
os.environ["ENVIRONMENT"] = "test"
os.environ.setdefault("POSTGRES_DB", "expense_tracker_test")

import asyncio
from collections.abc import AsyncIterator, Iterator

import pytest
from alembic.config import Config
from asgi_lifespan import LifespanManager
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from alembic import command
from app.core.config import settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app

assert settings.postgres_db.endswith("_test"), "Refusing to run tests against a non-test database!"

# NullPool: open a fresh connection each time. pytest-asyncio gives each test
# its own event loop, and pooled asyncpg connections can't hop between loops.
test_engine = create_async_engine(settings.database_url, poolclass=NullPool)
TestSessionLocal = async_sessionmaker(test_engine, expire_on_commit=False)


@pytest.fixture(scope="session", autouse=True)
def _migrated_database() -> Iterator[None]:
    async def reset_schema() -> None:
        engine = create_async_engine(settings.database_url, poolclass=NullPool)
        async with engine.begin() as conn:
            await conn.execute(text("DROP SCHEMA public CASCADE"))
            await conn.execute(text("CREATE SCHEMA public"))
        await engine.dispose()

    asyncio.run(reset_schema())
    command.upgrade(Config("alembic.ini"), "head")
    yield


@pytest.fixture(autouse=True)
async def _clean_tables() -> AsyncIterator[None]:
    yield
    table_names = ", ".join(t.name for t in Base.metadata.sorted_tables)
    async with test_engine.begin() as conn:
        await conn.execute(text(f"TRUNCATE {table_names} RESTART IDENTITY CASCADE"))


async def _override_get_db() -> AsyncIterator[AsyncSession]:
    async with TestSessionLocal() as session:
        yield session


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    """An HTTP client that calls the app in-process (no real server or network)."""
    app.dependency_overrides[get_db] = _override_get_db
    async with (
        LifespanManager(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac,
    ):
        yield ac
    app.dependency_overrides.clear()


USER_PAYLOAD = {
    "email": "ada@example.com",
    "full_name": "Ada Lovelace",
    "password": "correct-horse-battery",
}


@pytest.fixture
async def auth_client(client: AsyncClient) -> AsyncClient:
    """A client that is already registered + logged in (auth cookie stored)."""
    response = await client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    assert response.status_code == 201, response.text
    return client

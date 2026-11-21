"""Application settings, loaded from environment variables.

Twelve-Factor rule #3: config lives in the environment, not in code. The same
Docker image runs in dev, CI and prod; only env vars change.

pydantic-settings reads each field from an env var of the same name
(case-insensitive), falls back to a `.env` file for local development, and
*validates types at startup*: a typo like `ACCESS_TOKEN_EXPIRE_MINUTES=abc`
crashes immediately with a clear error instead of failing mysteriously later.
"""

from functools import lru_cache
from typing import Literal

from pydantic import Field, PostgresDsn, SecretStr, computed_field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",  # ignore unrelated env vars (PATH, HOME, ...)
    )

    # --- App ---------------------------------------------------------------
    app_name: str = "Expense Tracker API"
    environment: Literal["development", "test", "production"] = "development"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    # JSON logs for machines (prod log aggregators); pretty console logs for humans.
    log_json: bool = False

    # --- Database ----------------------------------------------------------
    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_user: str = "expense"
    postgres_password: SecretStr = SecretStr("expense")
    postgres_db: str = "expense_tracker"
    db_pool_size: int = 5
    db_max_overflow: int = 10

    # --- Auth --------------------------------------------------------------
    # SecretStr hides the value in logs/reprs: print(settings) shows '**********'.
    jwt_secret_key: SecretStr = Field(
        default=SecretStr("dev-insecure-change-me-in-production-0123456789")
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24  # 1 day
    auth_cookie_name: str = "access_token"
    # Cookies flagged Secure are only sent over HTTPS. Must be True in prod.
    cookie_secure: bool = False

    # --- CORS --------------------------------------------------------------
    # The browser talks to the API through the same origin (Next.js rewrite in
    # dev, nginx in prod), so CORS is only needed for tools hitting the API
    # directly from another origin.
    cors_origins: list[str] = ["http://localhost:3000"]

    @computed_field  # type: ignore[prop-decorator]
    @property
    def database_url(self) -> str:
        """SQLAlchemy URL. `postgresql+asyncpg` selects the async driver."""
        return str(
            PostgresDsn.build(
                scheme="postgresql+asyncpg",
                username=self.postgres_user,
                password=self.postgres_password.get_secret_value(),
                host=self.postgres_host,
                port=self.postgres_port,
                path=self.postgres_db,
            )
        )

    @model_validator(mode="after")
    def _check_production_safety(self) -> Settings:
        """Refuse to boot in production with dev defaults: fail fast, fail loud."""
        if self.environment == "production":
            secret = self.jwt_secret_key.get_secret_value()
            if secret.startswith("dev-") or len(secret) < 32:
                raise ValueError(
                    "JWT_SECRET_KEY must be a strong secret (>=32 chars) in production"
                )
            if not self.cookie_secure:
                raise ValueError("COOKIE_SECURE must be true in production")
        return self


@lru_cache
def get_settings() -> Settings:
    """Build Settings once and reuse it (lru_cache makes it a singleton)."""
    return Settings()


settings = get_settings()

# syntax=docker/dockerfile:1
# =============================================================================
# Multi-stage Dockerfile for the FastAPI backend.
#
#   base     -> python + uv
#   dev      -> all deps incl. dev tools, source bind-mounted, hot reload
#   builder  -> installs ONLY production deps into /app/.venv
#   runtime  -> tiny final image: python + .venv + source, runs as non-root
#
# Build a specific stage with `--target`, e.g. `docker build --target dev .`
# docker-compose.yml uses `dev`; docker-compose.prod.yml uses `runtime`.
# =============================================================================

ARG PYTHON_VERSION=3.14

# ---------------------------------------------------------------------------
FROM python:${PYTHON_VERSION}-slim AS base
# Copy the uv binary from its official image (pinned version = reproducible builds).
COPY --from=ghcr.io/astral-sh/uv:0.13.9 /uv /uvx /bin/
ENV \
    # Precompile .py -> .pyc at install time: faster container start.
    UV_COMPILE_BYTECODE=1 \
    # Copy files out of uv's cache instead of hard-linking (cache is a separate mount).
    UV_LINK_MODE=copy \
    # Use the image's Python; never let uv download another one.
    UV_PYTHON_DOWNLOADS=0 \
    # Print logs immediately (no buffering) so `docker logs` is live.
    PYTHONUNBUFFERED=1
WORKDIR /app

# ---------------------------------------------------------------------------
FROM base AS dev
# Install deps first, *before* copying source: Docker caches this layer, so
# editing code doesn't trigger a full re-install, only lockfile changes do.
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    uv sync --locked
ENV PATH="/app/.venv/bin:$PATH"
COPY . .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# ---------------------------------------------------------------------------
FROM base AS builder
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    uv sync --locked --no-dev
COPY . .

# ---------------------------------------------------------------------------
FROM python:${PYTHON_VERSION}-slim AS runtime
# Security: never run as root inside the container.
RUN groupadd --system --gid 1001 app \
 && useradd --system --uid 1001 --gid app --no-create-home app
WORKDIR /app
# Only the built venv + source come across. No uv, no build caches, no dev tools.
COPY --from=builder --chown=app:app /app /app
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    # uvicorn reads WEB_CONCURRENCY as its worker-process count.
    WEB_CONCURRENCY=2
USER app
EXPOSE 8000
# Docker marks the container "unhealthy" if /health stops answering.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=2)"]
# --proxy-headers: trust X-Forwarded-* from nginx so client IP/scheme are correct.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips=*"]

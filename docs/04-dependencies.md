# Every Dependency, and Why It's Here

Rule of thumb: every package is code you didn't write but must keep patched.
Add one only when it clearly beats writing the code yourself.

## Backend: runtime (`[project] dependencies`, shipped to production)

| Package | Role | Why this one |
|---|---|---|
| `fastapi` | Web framework: routing, dependency injection, OpenAPI docs | Async, type-hint driven; see ADR-003 |
| `uvicorn[standard]` | ASGI **server**, the process that listens on port 8000 and runs FastAPI | `[standard]` adds `uvloop` (faster event loop, Linux), `httptools` (fast HTTP parser), `watchfiles` (reload) |
| `pydantic[email]` | Data validation and serialisation (request/response schemas) | FastAPI's foundation; `[email]` adds `EmailStr` validation |
| `pydantic-settings` | Typed config from env vars / `.env` | Fails fast on bad config; see ADR-011 |
| `sqlalchemy[asyncio]` | ORM and SQL query builder | Industry standard; `[asyncio]` installs `greenlet` for async support |
| `asyncpg` | PostgreSQL driver (the bytes-on-the-wire part) | Fastest async Postgres driver for Python |
| `alembic` | Schema migrations | SQLAlchemy's official migration tool |
| `pyjwt` | Create and verify JSON Web Tokens | Small, well-maintained, focused |
| `pwdlib[argon2]` | Password hashing | Modern replacement for the unmaintained `passlib`; Argon2id is the OWASP-recommended algorithm |
| `structlog` | Structured logging | JSON in prod, pretty in dev, context binding (request_id) |

**Deliberately removed: `fastapi[standard]`.** That bundle also pulls in a
cloud-deploy CLI, Sentry and OpenTelemetry SDKs, Jinja2 and more (~40 packages).
We install `fastapi` + `uvicorn[standard]` explicitly instead. Add an
observability SDK on purpose when you choose a vendor.

## Backend: dev only (`[dependency-groups] dev`, *not* in the prod image)

| Package | Role |
|---|---|
| `pytest` | Test runner (`uv run pytest`) |
| `pytest-asyncio` | Runs `async def` tests (configured with `asyncio_mode = "auto"`) |
| `httpx` | HTTP client; with `ASGITransport` it calls the app in-process |
| `asgi-lifespan` | Runs the app's startup/shutdown hooks inside tests |
| `ruff` | Linter + formatter (replaces flake8, black, isort, pyupgrade, bandit-lite) |
| `mypy` | Static type checker (`--strict`) |
| `pre-commit` | Git hook manager that runs checks before each commit |

## Frontend: runtime (`dependencies`)

| Package | Role |
|---|---|
| `next`, `react`, `react-dom` | Framework and UI library |
| `@tanstack/react-query` | Server-state cache: fetching, caching, refetching, mutation invalidation |
| `react-hook-form` | Performant forms (uncontrolled inputs, minimal re-renders) |
| `zod` + `@hookform/resolvers` | Schema validation for forms (the browser-side twin of Pydantic) |
| `recharts` | Charts on the dashboard |

## Frontend: dev (`devDependencies`)

| Package | Role |
|---|---|
| `typescript`, `@types/*` | Type checking (`tsc --noEmit`) |
| `eslint`, `eslint-config-next` | Linting (React hooks rules, Next.js best practices, a11y) |
| `tailwindcss`, `@tailwindcss/turbopack` | Utility-first CSS (v4) and its Turbopack integration |
| `babel-plugin-react-compiler` | React Compiler: auto-memoisation (enabled by the Next 16 template) |
| `prettier`, `prettier-plugin-tailwindcss` | Code formatting; the plugin sorts Tailwind classes consistently |
| `vitest` | Unit test runner (Vite-based, Jest-compatible API) |
| `@tanstack/react-query-devtools` | In-browser panel to inspect the query cache (dev only) |

## Infrastructure images

| Image | Role |
|---|---|
| `postgres:18-alpine` | Database |
| `python:3.14-slim` | Backend base image (Debian slim; better wheel compatibility than Alpine for Python) |
| `ghcr.io/astral-sh/uv:0.13.9` | Copied into the build stage only, for installing deps |
| `node:24-alpine` | Frontend base image |
| `nginx:1.29-alpine` | Reverse proxy in the production stack |

## Keeping things updated

```powershell
cd backend;  uv lock --upgrade; uv sync; uv run pytest      # Python deps
cd frontend; pnpm update --latest; pnpm run check; pnpm test  # JS deps
```

Upgrade on a branch, let CI run, and read the changelogs for any **major**
version bump. In a team, a bot (Dependabot or Renovate) opens these PRs
automatically.

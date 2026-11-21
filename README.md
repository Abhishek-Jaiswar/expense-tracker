# Ledger: Expense Tracker

A multi-user expense tracker built as a reference for a **production-grade
Python + Next.js setup**: typed, tested, containerised and documented.

| Layer | Tech |
|---|---|
| API | Python 3.14 · FastAPI · SQLAlchemy 2 (async) · Alembic · Pydantic |
| Database | PostgreSQL 18 |
| UI | Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · TanStack Query |
| Tooling | uv · Ruff · mypy (strict) · pytest · pnpm · ESLint · Prettier · Vitest |
| Ops | Docker multi-stage images · Compose (dev + prod) · nginx · GitHub Actions |

**Features:** register/sign in (httpOnly cookie JWT), per-user categories
(eight seeded on sign-up), expenses with search, category and date filters and
pagination, a monthly overview with spending by category and a six-month
trend, and per-user display currency.

## Quick start

Prerequisites: Docker Desktop. For working outside Docker you also need
[uv](https://docs.astral.sh/uv/) and Node 24 with pnpm.

```powershell
cp .env.example .env
docker compose up --build
```

| URL | What |
|---|---|
| <http://localhost:3000> | The app. Create an account to start |
| <http://localhost:8000/docs> | Interactive API docs (dev only) |
| `localhost:5433` | PostgreSQL (`expense` / `expense`) |

## Documentation

Read these in order if you're new to Python tooling:

1. [Python environment primer](docs/01-python-environment-primer.md): venvs, uv, pyproject, mapped to npm concepts
2. [Project structure](docs/02-project-structure.md): every folder and file, and where new code goes
3. [Architecture decisions](docs/03-decisions.md): why each choice was made and what it costs
4. [Dependencies](docs/04-dependencies.md): every package and its job
5. [Development workflow](docs/05-development-workflow.md): daily commands, migrations, troubleshooting
6. [Deployment](docs/06-deployment.md): production stack and checklist

## Common commands

```powershell
# Backend (in backend/)
uv sync                                  # install deps
uv run uvicorn app.main:app --reload     # run the API
uv run pytest                            # tests (needs `docker compose up -d db`)
uv run ruff check . ; uv run mypy app tests
uv run alembic revision --autogenerate -m "msg" ; uv run alembic upgrade head

# Frontend (in frontend/)
pnpm dev ; pnpm check ; pnpm test ; pnpm build

# Production-like stack
docker compose -f docker-compose.prod.yml --env-file prod.env up --build -d
```

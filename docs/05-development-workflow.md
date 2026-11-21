# Development Workflow

## Option A: everything in Docker (simplest)

```powershell
cp .env.example .env            # first time only
docker compose up --build       # db + backend + frontend, with hot reload
```

- App: <http://localhost:3000>
- API docs (Swagger): <http://localhost:8000/docs>
- DB: `localhost:5433`, user/password `expense`/`expense`

Stop with `Ctrl+C`, or run `docker compose down`. `docker compose down -v`
also **deletes the database volume** (a fresh start, and it re-runs the init SQL).

## Option B: apps on your host, only Postgres in Docker (fastest feedback)

This is how most backend developers work day to day: debuggers, IDE test
runners and reloads all work natively.

```powershell
docker compose up -d db                      # just the database

# terminal 1: API
cd backend
cp .env.example .env                         # first time only
uv sync                                      # create .venv from uv.lock
uv run alembic upgrade head                  # apply migrations
uv run uvicorn app.main:app --reload         # http://localhost:8000

# terminal 2: UI
cd frontend
pnpm install
pnpm dev                                     # http://localhost:3000
```

## Everyday tasks

### Change the database schema

1. Edit or add a model in `backend/app/models/`. A new model must also be
   imported in `models/__init__.py`.
2. Generate a migration: `uv run alembic revision --autogenerate -m "add budgets table"`
3. **Read the generated file** in `alembic/versions/`. Autogenerate can't
   detect renames, and data migrations are always hand-written.
4. Apply it: `uv run alembic upgrade head`. Undo the last one: `uv run alembic downgrade -1`
5. The tests run all migrations from scratch, so `uv run pytest` validates them.

Useful: `uv run alembic history`, `uv run alembic current`,
`uv run alembic upgrade head --sql` (print the SQL without running it).

### Add an API endpoint (example: budgets)

1. Model + migration (above).
2. Schemas in `app/schemas/budget.py` (`BudgetCreate`, `BudgetRead`).
3. Service functions in `app/services/budgets.py`. Always filter by `user.id`.
4. Routes in `app/api/routes/budgets.py`, then `include_router` in `app/api/router.py`.
5. Tests in `tests/test_budgets.py`.
6. Frontend: types in `lib/types.ts` → calls in `lib/api.ts` → hooks in `lib/queries.ts` → page.

### Run the checks CI runs

```powershell
cd backend
uv run ruff format .; uv run ruff check . --fix; uv run mypy app tests; uv run pytest

cd frontend
pnpm format; pnpm check; pnpm test; pnpm build
```

### Git hooks

Run these from the **repo root**. `--project backend` uses the backend's
environment (where pre-commit is installed) without changing directory:

```powershell
uv run --project backend pre-commit install           # once; then hooks run on every commit
uv run --project backend pre-commit run --all-files   # run manually against everything
```

(`uv` must be on your PATH for the hooks; see the primer.)

### Inspect the database

```powershell
docker compose exec db psql -U expense -d expense_tracker
# \dt  list tables     \d expenses  describe a table     \q  quit
```

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `connection refused` on 5433 | DB container not running: `docker compose up -d db` |
| `relation "users" does not exist` | Migrations not applied: `uv run alembic upgrade head` |
| Tests fail with "non-test database" | `POSTGRES_DB` is set in your shell; tests need the `_test` DB |
| `expense_tracker_test` missing | The volume predates the init script: `docker compose down -v` then `up` |
| VS Code says packages "not installed" | Select the interpreter `backend/.venv/Scripts/python.exe` (Ctrl+Shift+P → "Python: Select Interpreter") |
| Hot reload not firing in Docker | Polling is enabled in compose; give it 1–2 s on Windows bind mounts |
| `uv` not recognised | Add it to PATH (see the primer) or use `python -m uv` |

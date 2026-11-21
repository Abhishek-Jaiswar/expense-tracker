# Python Environments: a Primer for JavaScript Developers

If you know Node/npm, you already understand 90% of this. The other 10% is
where Python differs, and that is where people get stuck.

## The mental map

| Node / JS world               | Python world (this project)               |
|-------------------------------|-------------------------------------------|
| `node` binary                 | `python` interpreter                      |
| `nvm` / `fnm` (Node versions) | `uv python install` (Python versions)     |
| `npm` / `pnpm`                | `uv`                                      |
| `package.json`                | `pyproject.toml`                          |
| `pnpm-lock.yaml`              | `uv.lock`                                 |
| `node_modules/`               | `.venv/` (the *virtual environment*)      |
| `dependencies`                | `[project] dependencies`                  |
| `devDependencies`             | `[dependency-groups] dev`                 |
| `pnpm install`                | `uv sync`                                 |
| `pnpm add zod`                | `uv add pydantic`                         |
| `pnpm add -D vitest`          | `uv add --dev pytest`                     |
| `pnpm exec eslint` / `npx`    | `uv run ruff`                             |
| ESLint + Prettier             | Ruff (lint + format in one tool)          |
| `tsc --noEmit`                | `mypy`                                    |
| Vitest / Jest                 | pytest                                    |
| Express / Fastify             | FastAPI                                   |
| Prisma / Drizzle (ORM)        | SQLAlchemy                                |
| `prisma migrate`              | Alembic                                   |
| Zod                           | Pydantic                                  |
| `dotenv`                      | pydantic-settings                         |
| `node server.js`              | `uvicorn app.main:app`                    |

## The one big difference: virtual environments

In Node, `node_modules/` sits next to your code and Node finds it
automatically. Python historically installed packages **globally**, into the
interpreter's own folder. Two projects needing different versions of the same
library would conflict.

A **virtual environment** (`.venv/`) is Python's fix. It is a folder that
contains:

- a link or copy of a specific Python interpreter (`.venv/Scripts/python.exe` on Windows),
- its own `site-packages/` folder, where packages are installed (the
  equivalent of `node_modules`).

When you run the venv's `python`, it only sees the venv's packages. Each
project gets its own isolated world.

### "Activating" a venv (and why you rarely need to)

Classic tutorials tell you to run `.venv\Scripts\activate` (Windows) or
`source .venv/bin/activate` (Mac/Linux). That only puts `.venv/Scripts` first
on your `PATH` for the current terminal, so `python` and `pytest` resolve to
the venv's copies.

With **uv you don't need to activate**: `uv run <command>` always runs inside
the project's venv, creating or syncing it first if necessary. That is why
every command in these docs starts with `uv run`.

## Why uv (and not pip / poetry / pipenv / conda)?

Python packaging went through many tools. As of 2026, **uv** (by Astral, the
makers of Ruff) is the de-facto standard for new projects:

- **One tool** replaces pip, pip-tools, virtualenv, pyenv and poetry.
- **Very fast** (written in Rust): installs take seconds, not minutes.
- **Lockfile** (`uv.lock`) records the exact version and hash of every
  package, so dev, CI and prod install identical bits.
- **Manages Python versions itself**: `.python-version` says `3.14`, and uv
  downloaded that interpreter for this project without touching your system
  Python (3.15).

You will still see `pip install -r requirements.txt` in older projects. That
is the "old way": no lockfile semantics, no separation of dev dependencies,
and a manual venv.

## Files you will see in `backend/`

| File               | What it is                                              | Commit it? |
|--------------------|---------------------------------------------------------|------------|
| `pyproject.toml`   | Project metadata, dependencies, all tool configs        | Yes        |
| `uv.lock`          | Exact resolved versions (generated; never hand-edit)    | Yes        |
| `.python-version`  | Python version uv should use (`3.14`)                   | Yes        |
| `.venv/`           | The installed environment (generated)                   | **No**     |
| `__pycache__/`     | Compiled bytecode cache (generated)                     | **No**     |
| `.env`             | Your local secrets/config                               | **No**     |
| `.env.example`     | Template listing every env var                          | Yes        |

## Python language notes for this codebase

- **Packages and `__init__.py`.** A folder with an `__init__.py` is a
  *package*, which makes `from app.core.config import settings` work.
  Imports are absolute from the `backend/` folder.
- **Type hints** (`def f(x: int) -> str:`) are optional at runtime but we
  enforce them with `mypy --strict`. It is TypeScript-like safety for Python.
- **`async def` / `await`** work like JS async/await. FastAPI runs on an
  event loop (asyncio). One rule: never call blocking I/O (like `time.sleep`
  or `requests.get`) inside `async def`, because it freezes the whole server.
  Ruff's `ASYNC` rules catch this.
- **Decorators** (`@router.get("/health")`) are functions wrapping functions,
  similar in spirit to Express's `app.get(...)` registration.
- **`Annotated[int, Query(ge=1)]`** attaches metadata (validation rules) to a
  type. FastAPI and Pydantic read it.
- **Context managers** (`async with SessionLocal() as session:`) guarantee
  cleanup, like a `try/finally`.

## Daily commands (run inside `backend/`)

```powershell
uv sync                       # install/refresh everything from uv.lock (like `pnpm install`)
uv add httpx                  # add a runtime dependency
uv add --dev pytest-cov       # add a dev-only dependency
uv remove httpx               # remove a dependency
uv lock --upgrade             # bump every package to its latest allowed version
uv tree                       # show the dependency tree

uv run uvicorn app.main:app --reload   # run the API with hot reload
uv run pytest                          # run tests
uv run ruff check . --fix              # lint (+ autofix)
uv run ruff format .                   # format
uv run mypy app tests                  # type-check
uv run alembic upgrade head            # apply DB migrations
```

## Getting `uv` on your PATH (one-time)

uv was installed with `python -m pip install --user uv`, which put `uv.exe` in
`%APPDATA%\Python\Python315\Scripts`. That folder isn't on your PATH yet. Add
it once (PowerShell), then **open a new terminal**:

```powershell
[Environment]::SetEnvironmentVariable(
  "Path",
  [Environment]::GetEnvironmentVariable("Path", "User") + ";$env:APPDATA\Python\Python315\Scripts",
  "User")
```

Alternatively, install uv with Astral's standalone installer, which manages
the PATH for you: <https://docs.astral.sh/uv/getting-started/installation/>

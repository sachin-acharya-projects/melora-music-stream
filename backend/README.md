# Melora Backend

FastAPI API for searching, streaming and organizing music (YouTube / YouTube
Music), plus a separate background worker process.

## Layout

```text
app/
  main.py            app factory (create_app) only
  api/               router.py (mounts every feature under /api/v1), deps/ (db session, auth)
  core/              config (+ production checks), security (JWT/bcrypt), exceptions
                     (DomainError -> HTTP), logging, pagination, rate_limit, text (LIKE escaping)
  db/                base (declarative base, mixins), session, registry (all models, for Alembic),
                     types (UTCDateTime), job_queue (lease/retry helpers for worker queues)
  integrations/      every external call: ytmusic/, youtube/ (yt-dlp), musicbrainz/ (shared
                     1 req/s gate + cache), lyrics, thumbnails, google, cache/ (memory + Redis)
  features/<domain>/ router.py (thin) · service.py (instances, raise DomainErrors, no FastAPI)
                     · repository.py (the only place that queries) · schemas.py · models.py
  workers/           `python -m app.workers`: release refresh, recording/release enrichment,
                     genre resolution (threads, outside the API process)
  admin_panel/       sqladmin console, mounted at /sqladmin
  scripts/           make_admin.py (`python -m app.scripts.make_admin you@example.com`)
tests/<domain>/      mirrors app/features; tests never touch the network or a real Redis
```

## Running (from `backend/`)

```bash
uv sync --extra dev
uv run uvicorn app.main:app --reload      # API; runs Alembic migrations on startup
uv run python -m app.workers              # background workers (separate process)
```

Set `WORKERS_IN_PROCESS=true` to run the workers inside the API process instead
(development convenience only). Health check: `GET /api/v1/health`.

Important settings (env or `.env`): `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET_KEY`,
`SESSION_SECRET_KEY`, `BACKEND_CORS_ORIGINS`, `ENVIRONMENT` (`development` |
`production`), `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `ROOT_ADMIN_EMAIL`.
With `ENVIRONMENT=production` startup fails if either secret is a default or
CORS contains `*`.

## Checks

```bash
uv run ruff check . && uv run ruff format --check . && uv run mypy app tests alembic && uv run pytest
```

New migrations: `uv run alembic revision --autogenerate -m "..."`, then review
the generated file (keep only intended changes).

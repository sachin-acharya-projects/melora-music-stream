# Melora

Self-hosted music streaming: search YouTube / YouTube Music, stream and
download tracks, build and share playlists, follow artists, and get listening
stats and recommendations. FastAPI backend, React web app / PWA, React Native
mobile app.

| | |
|---|---|
| `backend/` | FastAPI API + background worker (Python 3.12, uv, SQLAlchemy, Alembic) — see [backend/README.md](backend/README.md) |
| `frontend/` | React 19 + Vite + Tailwind 4 web app / PWA (pnpm) |
| `libs/` | Shared JS packages (bug reporter) |
| `mobile/` | React Native / Expo app |
| `docs/` | [Architecture](docs/ARCHITECTURE.md) · [Design system](docs/design-system.md) · [Improvement backlog](docs/IMPROVEMENTS.md) · [Deployment secrets](docs/deployment/github-secrets.md) · [Deploy hook](docs/deployment/MELORA-DEPLOY.md) |

## Quick start (Docker)

```bash
cp .env.example .env          # fill in GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET for login
make docker-build-fullstack
make docker-run-fullstack     # app on http://localhost:${PORT}
```

`docker-compose.yml` starts Postgres, Redis and the all-in-one app container
(nginx + API + worker). Data lives in the `melora_postgres`, `melora_redis`
and `melora_data` volumes. `make docker-clean` keeps them; `make docker-nuke`
deletes them (asks first).

## Local development

Requires Python 3.12+ with [uv](https://docs.astral.sh/uv/), Node 24 with
pnpm, and Postgres + Redis (`docker compose up postgres redis -d` is enough).

```bash
make install     # uv sync + pnpm install
make dev         # API (:8000) + background worker + Vite dev server (:5173)
make check       # everything CI runs: lint, format, types, tests, build
```

Other useful targets: `make test`, `make lint`, `make format`,
`make migrate-create MESSAGE="…"`, `make migrate-apply`. Run `make` for the
full list.

## URLs

| Path | What |
|---|---|
| `/` | Web app |
| `/api/v1/…` | REST API (`/api/v1/health` for health checks) |
| `/admin` | In-app admin area (admin role): catalog, songs, users, bug reports |
| `/sqladmin` | Raw database console (admin role) |
| `/docs` | Interactive API docs — local dev server only (`:8000/docs`); hidden behind nginx |

## Admin

Users with the `admin` role get `/admin`:

- **Dashboard** — catalog size, published / hidden / featured counts, users, play activity.
- **Artists** — search the full catalog, import artists from YouTube (single or batch by name, channel ID or URL), edit, feature, publish / hide, delete.
- **Songs** — import a song or a whole YouTube playlist, edit, feature, publish / hide, delete.
- **Users** — grant / revoke admin, activate / deactivate accounts.

Only **published** content appears in browse, search, discover and
recommendations. Set `ROOT_ADMIN_EMAIL` to bootstrap the first admin; that
account is the only one that can change other admins.

## Deployment

Pushes to `main` run CI (`.github/workflows/ci.yml`) and, if it passes,
`deploy.yml` builds the image (tagged `latest` and the commit SHA), pushes it
to the private registry and runs `scripts/melora-deploy` on the server over
Tailscale. Required GitHub secrets are listed in
[docs/deployment/github-secrets.md](docs/deployment/github-secrets.md);
`scripts/set_secret.sh` sets them.

The server side is a hardened root hook, `scripts/melora-deploy`. It checks the uploaded compose file
against a policy, syncs the database password from the `POSTGRES_PASSWORD` secret (so rotating it is a
GitHub-only change), then pulls and health-checks. How it works, the security model and setup:
[docs/deployment/MELORA-DEPLOY.md](docs/deployment/MELORA-DEPLOY.md). Manual end-to-end setup:
[STEP-BY-STEP.md](docs/deployment/STEP-BY-STEP.md). Scripted setup:
[SETUP.md](docs/deployment/SETUP.md) (`scripts/server/setup-melora-deploy.sh`).

## License

[MIT](LICENSE)

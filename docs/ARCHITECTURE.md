# Melora — Architecture

How the code is organised and the rules that keep it that way. Reviewers:
a change that breaks a rule below needs a reason in the PR description.

```
melora-music-stream/
├── backend/          FastAPI API + background worker (Python 3.12, uv)
├── frontend/         React 19 + Vite + Tailwind 4 web app / PWA (pnpm)
├── libs/             Shared JS packages (bug-reporter), consumed via the pnpm workspace
├── mobile/           React Native / Expo app (separate, not covered here)
├── docs/             Architecture, design system, backlog, deployment notes
├── scripts/          Container entrypoint, deploy + secrets helpers
├── Dockerfile        One image: built SPA + backend + nginx
├── nginx.conf        Serves the SPA, proxies /api, /media, /sqladmin
└── docker-compose*.yml  dev (own Postgres/Redis) · prod (homelab networks)
```

## Runtime

One container runs three processes (`scripts/start.sh`):

| Process | What | Notes |
|---|---|---|
| nginx `:80` | SPA, gzip, security headers, reverse proxy | `/api/*`, `/media/*`, `/sqladmin` → backend; everything else → `index.html` |
| uvicorn `127.0.0.1:8000` | FastAPI API | runs Alembic migrations on startup; unprivileged user |
| `python -m app.workers` | release refresh + MusicBrainz enrichment queues | separate process so blocking I/O never stalls the API |

Postgres and Redis are separate services. Redis is a cache only — the app
must keep working (slower) when it is down.

---

## Backend (`backend/app`)

```
app/
├── main.py            create_app(): middleware, routers, exception handlers. No business logic.
├── core/              config (pydantic-settings, no import side effects, prod validation),
│                      security (JWT), exceptions (DomainError hierarchy + HTTP mapping),
│                      logging, pagination, text helpers (escape_like)
├── db/                engine/session, declarative base + mixins, registry (imports every model for Alembic)
├── integrations/      the ONLY code that talks to the outside world
│   ├── ytmusic/       one shared client: timeouts, caching
│   ├── youtube/       yt-dlp + channel scraping
│   ├── musicbrainz/   shared 1 req/s rate gate + cache for every MB caller
│   ├── lyrics.py, thumbnails.py
│   └── cache/         memory + Redis tiers
├── features/<domain>/ one folder per domain: auth, users, songs, artists, albums, playlists,
│   │                  playlist_sharing, search, history, stats, discover, recommendations,
│   │                  releases, recordings, radio, notifications, bug_reports, playback_state,
│   │                  media, admin, cache
│   ├── router.py      HTTP only: parse → call service → response_model
│   ├── service.py     business rules (split into more files when it grows: e.g. artists/discography.py)
│   ├── repository.py  all queries for the domain
│   ├── schemas.py     Pydantic request/response models
│   ├── models.py      SQLAlchemy models owned by the domain
│   └── exceptions.py  domain errors (NotFound, Forbidden, Conflict …)
├── workers/           python -m app.workers — long-running loops, sync code, own DB sessions
├── admin_panel/       sqladmin, mounted at /sqladmin
└── api/               router.py (mounts every feature router under /api/v1), deps/ (DB session, current user)
```

### Rules

1. **Dependency direction**: `router → service → repository → models`;
   anything may use `core/` and `integrations/`; `integrations/` never imports
   `features/`. Features talk to each other through the other feature's
   service, never its repository or models.
2. **Routers are thin.** No queries, no branching business logic, no
   `try/except` around service calls. Every route declares a `response_model`.
3. **Services never import `fastapi`.** They raise `DomainError` subclasses;
   `core/exceptions.py` maps them to status codes. Services are instances
   provided through `Depends`, which keeps them swappable in tests.
4. **Only repositories query the database.** Relationships default to
   `lazy="raise"`; a query that needs a relation loads it explicitly
   (`selectinload`/`joinedload`). This makes N+1 and accidental graph loads
   fail loudly in tests.
5. **Sync vs async**: a route is `async def` only if everything it awaits is
   truly async. Anything touching SQLAlchemy (sync) or blocking HTTP is a
   plain `def` (FastAPI runs it in the threadpool).
6. **Errors**: catch the narrowest exception you can handle, log it with
   context, and never return `str(exc)` to clients. A broad `except Exception`
   is allowed only at a documented boundary (worker loop iteration,
   best-effort side effect) and must log.
7. **External calls** go through `integrations/` with explicit timeouts, and
   are mocked at that boundary in tests. Tests never hit the network.
8. **Config** comes from `core/config.Settings`. New settings get a safe dev
   default; secrets get a validator that rejects defaults when
   `ENVIRONMENT=production`.
9. **Migrations**: every model change ships with an Alembic revision; never
   edit an applied revision.

### Tests (`backend/tests`)

Mirror `features/` (`tests/<domain>/test_*.py`). Shared fixtures in
`tests/conftest.py`: in-memory SQLite session, `client`, users/admins with
auth headers, an in-memory Redis fake (the suite must never touch the Redis
in `REDIS_URL`). Run: `cd backend && uv run pytest`.

---

## Frontend (`frontend/src`)

```
src/
├── app/               main.tsx, providers (React Query, MotionConfig, Auth, theme),
│                      router/ (single lazy route table + one set of guards), shell/ (layout, nav, player slot)
├── features/<name>/   auth, player, queue, search, home, discover, artists, albums, playlists,
│   │                  library, history, stats, notifications, profile, radio, bug-reports,
│   │                  admin, sharing, theme, pwa
│   ├── api.ts         endpoint calls for this feature (uses shared/api/http)
│   ├── hooks/         React Query hooks + use-* controller hooks
│   ├── components/    feature-only components
│   ├── pages/         route components (lazy-loaded)
│   ├── store.ts       zustand store, if the feature has client state
│   ├── types.ts
│   └── index.ts       the feature's public API
└── shared/
    ├── ui/            primitives: Button, IconButton, Dialog, DropdownMenu, SongRow, Pagination,
    │                  Skeleton, EmptyState, QueryState, Spinner, Container …
    ├── hooks/         useDebounce, useClickOutside, useTitle, useDragScroll
    ├── api/http.ts    axios instance: auth header, single-flight token refresh, logout on failure
    ├── lib/           formatDuration & other formatters, cn()
    ├── types/         cross-feature types (Song, Page<T> …)
    └── config.ts
```

### Rules

1. **Imports**: `app → features → shared`. A feature imports another feature
   only through its `index.ts`; `shared/` imports nothing from `features/`.
   Use the aliases `@/app`, `@/features/*`, `@/shared/*`.
2. **One component per file**, files `kebab-case.tsx`, components
   `PascalCase`. Hooks are `use-*.ts`; only files that return JSX are `.tsx`.
3. **Size**: components stay under ~250 lines. Pages compose sections; state
   and side effects live in a `use-<page>` controller hook.
4. **Server state** lives in React Query (keys defined next to the feature's
   `api.ts`). **Client state** lives in a feature `store.ts` (zustand) and is
   always read with selectors — never `useStore()` with no selector.
5. **Every query has three states** rendered via `QueryState`: loading
   (skeleton), error (message + retry), empty (`EmptyState`).
6. **Use the primitives.** No hand-built overlays (`Dialog`), no new song
   rows (`SongRow`), no ad-hoc debounce (`useDebounce`), no inline duration
   formatting (`formatDuration`).
7. **Styling** follows [design-system.md](design-system.md): tokens only for
   brand/surface/text colors, the z-index scale, focus-visible rings,
   reduced motion.
8. **Tests** sit next to the code (`*.test.ts[x]`), run with Vitest +
   Testing Library: `pnpm test`.

---

## Quality gates

`make check` locally and `.github/workflows/ci.yml` on every PR run:
backend `ruff check`, `ruff format --check`, `mypy app` (strict), `pytest`;
frontend `typecheck`, `lint` (incl. jsx-a11y), `format:check`, `test`,
`build`. `deploy.yml` deploys only after CI passes.

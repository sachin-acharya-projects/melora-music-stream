# Melora — Improvement Backlog

A prioritised list of everything that can be improved in the web app and
backend: architecture, logic, security, performance, UI/design, UX,
features, and tooling. Mobile (`mobile/`) is out of scope for this review.

Snapshot: `main` @ `650c580` (PR #73), reviewed 2026-12-02.

**Priority** — **P0** broken / insecure / data-loss risk · **P1** real user or
maintainer pain · **P2** polish, scale, nice-to-have.

**Status** — ✅ done on `refactor/architecture` · 🔧 in progress on
`refactor/architecture` · 💡 proposed (not started).

File references point at `main` as reviewed; files move during the refactor
(see [ARCHITECTURE.md](ARCHITECTURE.md)).

---

## 1. Architecture

| # | P | Status | Item |
|---|---|---|---|
| A1 | P1 | 🔧 | **Backend has no consistent layering.** Services are classes of `@staticmethod`s (231 of them) mixed with module singletons; there is no repository layer; services raise `HTTPException` (82×) so business logic is coupled to HTTP. → Feature modules (`features/<domain>/{router,service,repository,schemas}`), domain exceptions mapped by handlers in `core/exceptions.py`. |
| A2 | P1 | 🔧 | **God files.** `services/artist.py` 1411 lines, `playlists.py` 824, `ytmusic.py` 543, `admin.py` 541. → Split by responsibility (catalog, discography, suggestions, follow, identity …). |
| A3 | P1 | 🔧 | **86 endpoints return `dict[str, Any]`**; only 4 declare `response_model`. No contract for the frontend, no OpenAPI types. → Pydantic response models everywhere. |
| A4 | P1 | 🔧 | **External APIs called from everywhere.** Bare `YTMusic()` at `artist.py:594,817,1162` and `lyrics.py:31` bypass the timeout/caching wrapper; `ArtistEnricher` (`metadata_enrichment.py:27,48`) calls MusicBrainz directly, skipping the shared rate gate. → `integrations/` package is the only place that talks to YouTube / YTMusic / MusicBrainz. |
| A5 | P1 | 🔧 | **Four caching mechanisms** (memory+Redis `core/cache.py`, in-process `_SUGGESTIONS_CACHE`, JSON-column caches in `artist.channel_metadata`, disk thumbnails); admin "cache enabled" settings are read but never enforced. → One cache abstraction in `integrations/cache`. |
| A6 | P0 | 🔧 | **Background workers run inside the API event loop** (`main.py:26-61`) and call blocking code (`time.sleep` up to 30 s in `recordings.py:98-132`, sync httpx, sync SQLAlchemy) → the whole API freezes while they run. → Separate worker process `python -m app.workers` (started by `scripts/start.sh`). |
| A7 | P1 | 🔧 | **Frontend organised by file type** (`components/`, `pages/`, `hooks/`, `services/`), with zustand stores living in `hooks/` and their types in `store/`. → Feature folders (`features/<name>/{api,hooks,components,pages,store}`) + `shared/` + `app/`. |
| A8 | P1 | 🔧 | **Oversized React components**: `playlist-detail.tsx` 1134 lines (20 `useState`), `playlist-collection.tsx` 849, `NowPlaying.tsx` 646, `AdminArtists.tsx` 614, `Artists.tsx` 580, `search-results.tsx` 579, `Home.tsx` 529. → ≤ ~250 lines, logic in `use-*` controller hooks. |
| A9 | P1 | 🔧 | **Duplicated frontend logic**: ~6 song-row implementations (incl. two `reorder-item`s), 7 hand-rolled debounces, 13 hand-built modals, 2 token-refresh implementations (`http.ts:98` vs unused `auth.service.ts:90`), 4 copies of the auth-loading spinner. |
| A10 | P2 | 🔧 | **Inconsistent naming** — PascalCase and kebab-case pages side by side, `usePlaylistMenu.tsx` returns JSX, `@/lib/utils` vs `@/utils/`, singular `services/artist.py` vs plural siblings, three different "admin" modules. |
| A11 | P2 | 🔧 | **Config side effects** — importing `core/config.py` creates directories (`config.py:183-187`, again in `main.py:188`); unused `PLAYLIST_FILE`. |
| A12 | P1 | 🔧 | **Capacitor shell is dead weight** (`frontend/android/`, `src/plugins/`, 8 `@capacitor/*` deps, 3 never imported) now that native lives in `mobile/`. → Removed. |
| A13 | P2 | 💡 | **Generate a typed API client** from the backend OpenAPI schema (e.g. `openapi-typescript`) once response models exist, replacing the 377-line hand-written `types/index.ts`. Could also be shared with `mobile/`. |
| A14 | P2 | 💡 | **Job queue** — enrichment queues are hand-rolled DB tables polled by loops. Fine for now; if throughput or retries grow, move to a real queue (RQ/Arq/Celery on the existing Redis). |

## 2. Logic & bugs

| # | P | Status | Item |
|---|---|---|---|
| L1 | P0 | 🔧 | **Skipped songs record 0 s listened.** `audio-player.tsx:210-223` flushes `progress` on song change, but `playNext`/`setPlaylist` (`usePlayer.ts:53,86`) reset `progress` to 0 in the same update. Stats, history and recommendations are all skewed. |
| L2 | P1 | 🔧 | **Closing the mini-player** (`audio-player.tsx:263`) only clears `currentSong`; `isPlaying`, `playlist`, `currentIndex` stay stale and nothing syncs to the backend. |
| L3 | P1 | 🔧 | **Previous wraps around** to the last song even with repeat off (`usePlayer.ts:102-105`), unlike `playNext`. |
| L4 | P1 | 🔧 | **No audio error handling** — no `<audio onError>`; stream URLs cached 5 min (`useStreaming.ts:9`) are never refetched when they expire; repeat-one `play()` has no `.catch` (`audio-player.tsx:203`). |
| L5 | P1 | 🔧 | **Logged-in ghost state** — when token refresh fails `http.ts:172` clears tokens but AuthContext keeps `user`, so the UI looks logged in while every call 401s. |
| L6 | P2 | 🔧 | **Keyboard shortcuts re-register every tick** (`NowPlaying.tsx:141-185` depend on `progress`), and only work on that page. |
| L7 | P1 | 🔧 | **Release tracks are replaced even on an identity conflict** (`releases.py:310-342` vs the conflict logged at 362-368) → can attach the wrong tracklist. |
| L8 | P1 | 🔧 | **Identity conflicts recorded as "no match"** for 30 days (`recordings.py:352` → `recording_enrichment.py:250-255`); unique-constraint races fall into the generic retry path. |
| L9 | P1 | 🔧 | **Race on artist identity insert** (`artist.py:1379-1399` check-then-insert, no savepoint). |
| L10 | P1 | 🔧 | **Release-enrichment starvation** — already-resolved releases are skipped without a job row (`release_enrichment.py:322-327`) and keep occupying the newest-N window every cycle. |
| L11 | P2 | 🔧 | **Enrichment throughput** — one job per 300 s ≈ 288 recordings/day. Batch within the 1 req/s MusicBrainz limit instead. |
| L12 | P2 | 🔧 | Naive vs aware UTC timestamps mixed in job tables; completed path doesn't record `attempts`; `str(exc)` stored in `last_error`. |
| L13 | P1 | 🔧 | **Redis wrapper bugs** (`core/redis.py`): `JSONDecodeError` caught around `get()` instead of `json.loads`; `TimeoutError` never caught; dead `else` in `incr`; every cache miss waits 5 s when Redis is down (needs a circuit breaker). |
| L14 | P1 | ✅ | **Test suite wiped the developer's Redis** — `conftest.py` ran `invalidate_pattern("*")` on the real `REDIS_URL`. Now uses an in-memory fake. |
| L15 | P1 | 🔧 | **16 tests already failing on `main`**, several because they reach the real network (e.g. `ytmusic.get_artist(..., params=)` TypeError at `artist.py:853`). |
| L16 | P1 | 💡 | **Playlist item order is not persisted on the backend** (from roadmap notes) — reorder in the UI is lost on reload. |
| L17 | P2 | 🔧 | `ToastContainer theme='light'` hardcoded (`app.tsx:369`) — wrong in dark mode. |

## 3. Security

| # | P | Status | Item |
|---|---|---|---|
| S1 | P0 | 🔧 | **CORS `["*"]` with `allow_credentials=True`** by default (`config.py:28`, `main.py:160`) and as the CI/compose fallback. → Explicit origins; startup refuses `*` in production. ✅ compose/CI side done. |
| S2 | P0 | 🔧 | **JWT secret default reused as the session/sqladmin secret** (`config.py:40`, `main.py:171`). → Separate `SESSION_SECRET_KEY`; production refuses defaults. ✅ compose/CI/deploy side done. |
| S3 | P0 | 🔧 | **`/media/stream` and `/media/download` are unauthenticated**; download runs yt-dlp + ffmpeg synchronously and fills `downloads/` without limit → trivial resource exhaustion. |
| S4 | P0 | 🔧 | **SSRF via playlist import** — `PlaylistImport.url: str` (`schemas/song.py:35`) goes straight to yt-dlp's generic extractor. → Allowlisted YouTube hosts. |
| S5 | P1 | 🔧 | **TLS verification disabled** for yt-dlp (`youtube.py:376 nocheckcertificate`). |
| S6 | P1 | 🔧 | **Thumbnail proxy follows redirects off the allowlist** (`thumbnail.py:160`, host checked only on the first URL). |
| S7 | P1 | 🔧 | **Tokens in the OAuth redirect query string** (`auth.py:123-127`) → land in browser history / proxy logs. → One-time code + `POST /auth/exchange`. |
| S8 | P1 | 🔧 | **Logout is a no-op** (`auth.py:160`) — tokens can't be revoked. → `token_version` claim. |
| S9 | P2 | 🔧 | `/refresh` parses a raw JSON body with no schema (`auth.py:152`). |
| S10 | P2 | 🔧 | `ilike(f"%{x}%")` without escaping `%`/`_` (users, artist, admin, playlists). |
| S11 | P2 | 🔧 | `str(e)` leaked in 500 responses (`media.py:17,30,45`, `search.py:60,73`). |
| S12 | P2 | 🔧 | Access/refresh tokens in `localStorage` (XSS-readable). Proposed follow-up 💡: refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie, access token in memory. |
| S13 | P1 | ✅ | **Public `/docs` and `/openapi.json`** in production nginx. → 404 in prod. |
| S14 | P1 | ✅ | **Prod compose fell back to insecure defaults** (JWT `change-me…`, Postgres `melora`, CORS `*`). → `${VAR:?}` required. |
| S15 | P2 | ✅ | Container ran everything as root; Dockerfile baked a credentialed `DATABASE_URL`; dev compose published Postgres/Redis on all interfaces. |
| S16 | P2 | ✅ | `.env.production` / `OIDC` were ignored only via the local `.git/info/exclude` — any other clone could commit them. |
| S17 | P2 | 💡 | Add a Content-Security-Policy (needs an audit of inline styles from framer-motion / the bug-reporter first). |
| S18 | P2 | 💡 | Rate-limit auth endpoints and `/media/download` per user (the in-memory `MemoryRateLimiter` is per-process and unlocked). |

## 4. Performance

| # | P | Status | Item |
|---|---|---|---|
| P1 | P0 | 🔧 | **Every authenticated request loads the user's whole graph** — `user.py:54-91` `selectin` loads playlists, collaborations, followed artists (→ their followers, releases), full `listening_history`, stats. `song.py:137,141` loads every play of a song + its recording graph. → `lazy="raise"` + explicit loading; the auth dependency loads one row. |
| P2 | P1 | 🔧 | **Missing indexes**: `(user_id, played_at)` on `listening_history`; `func.lower(songs.uploader)` filters can't use an index. |
| P3 | P1 | 🔧 | **Blocking work in `async def` routes**: `admin.py:24,33,43`, `bug_reports.py:61`, `google_callback → save_avatar` (sync `httpx.get`). |
| P4 | P1 | 🔧 | **Stats endpoint unbounded** — loads full history and calls MusicBrainz in-request (`stats.py:66-75,134`). |
| P5 | P1 | 🔧 | **Release refresh loads all users** with their eager graphs (`main.py:76`). |
| P6 | P2 | 🔧 | Unbounded `ThreadPoolExecutor(max_workers=len(top_names))` (`artist.py:637`). |
| P7 | P1 | 🔧 | **No code splitting** — every page eagerly imported in `app.tsx`. → `React.lazy` per route. |
| P8 | P1 | 🔧 | **Player re-renders on every `timeupdate`** (`usePlayerStore()` without selectors in `audio-player.tsx`, `NowPlaying.tsx`). |
| P9 | P2 | ✅ | nginx had no gzip and no long-lived caching for fingerprinted assets. |
| P10 | P2 | 💡 | **Stream URL cache + prefetch** (roadmap 4.2): Redis-cache resolved stream URLs (~3 h), prefetch song N+1, warm the first 5 on playlist load. |
| P11 | P2 | 💡 | **Audio file cache** (roadmap 4.1) with size cap + LRU eviction. |
| P12 | P2 | 💡 | Single uvicorn worker in production; consider `--workers 2-4` once workers are out of process (they now are). |

## 5. UI / design

Rules live in [design-system.md](design-system.md).

| # | P | Status | Item |
|---|---|---|---|
| D1 | P1 | 🔧 | **No brand token** — ~650 raw `red-*`, ~880 `gray-*`, plus `neutral`/`purple`/`blue` utilities against ~129 token classes; `#ef4444` hardcoded in the PWA manifest. → Tokens resolving to today's exact colors (no visual change). |
| D2 | P0 | 🔧 | **Modals render under the navbar and mini-player** — modals use `z-50`, navbar `z-1000`, player/tab bar `z-100`; other layers use `-z-5000`, `z-[1100]`, `z-5000`. → One z-index scale (nav 100 · player 110 · modal 120 · toast 130). |
| D3 | P1 | 🔧 | **No shared primitives** — no `Dialog`, `SongRow`, `Pagination`, `Skeleton`, `EmptyState`; the only skeleton is unused. |
| D4 | P2 | 🔧 | Magic layout numbers for player clearance (`pb-44`, `pb-24`, `bottom-28`). → One token. |
| D5 | P2 | 💡 | **Visual redesign** (dark-first stage, Spotify/YT Music/Amazon reference mix) — designed and partly built in the old checkout's WIP, preserved on branch `wip/ui-revamp-unreviewed` for evaluation. |
| D6 | P2 | 💡 | Unify artwork placeholders (surface-3 + soft brand glyph) and remove gradient placeholders. |

## 6. UX & accessibility

| # | P | Status | Item |
|---|---|---|---|
| U1 | P1 | 🔧 | **~25 pages have no error state** — a failed request renders as empty or infinite loading (AlbumDetail, ArtistProfile, History, Playlists, Stats, Notifications, Admin pages, …). → Shared `QueryState` with retry. |
| U2 | P1 | 🔧 | **Modals aren't accessible** — no `role="dialog"`/`aria-modal`, no focus trap, Esc works in only 3 places. |
| U3 | P1 | 🔧 | **Clickable `div`s** (`usePlaylistMenu:136`, `queue-item-menu:62`, `playlist-detail:378`, `navbar:165`, `mini-player:44`) — not keyboard reachable; only 13 `aria-label`s app-wide. |
| U4 | P2 | 🔧 | framer-motion animations ignore `prefers-reduced-motion` (no `MotionConfig`). |
| U5 | P1 | 🔧 | **Reloading any `/admin/*` page opens sqladmin** instead of the React admin (nginx routed `/admin` to the backend). ✅ nginx side; sqladmin moves to `/sqladmin`. |
| U6 | P1 | ✅ | **Bug reports with screenshots > 1 MB were rejected** (nginx default `client_max_body_size`). |
| U7 | P2 | 💡 | Global keyboard shortcuts (space, ←/→, M, N/P) available on every page, with a `?` cheat sheet. |
| U8 | P2 | 💡 | Offline / flaky-network handling: a banner when offline, queue mutations, retry. |
| U9 | P2 | 💡 | Mobile-web polish from the roadmap: better list scrolling, bigger player touch targets, PWA install prompt timing. |

## 7. Features (roadmap, not started)

| # | P | Item |
|---|---|---|
| F1 | P1 | **Persist playlist item order** (see L16). |
| F2 | P1 | **Playlist URL input in search** — paste a playlist URL to browse/import selectively. |
| F3 | P1 | **Duplicate protection** — adding a song already in a playlist is a silent no-op on the backend. |
| F4 | P1 | **Playlist sync** — re-import only new items from a linked YouTube playlist on demand. |
| F5 | P2 | **Crossfade & gapless playback** (Web Audio `GainNode`, 0–12 s setting, prefetch next stream). |
| F6 | P2 | **Equalizer & visualizer** (10-band EQ presets, per-user custom presets). |
| F7 | P2 | **Smart queue / autoplay** — continue with related songs when the queue ends. |
| F8 | P2 | **Party mode** — shared listening sessions over WebSockets. |
| F9 | P2 | **Email / push notification providers** — `providers.py:84,99` are TODO stubs. |
| F10 | P2 | **Artist enrollment & uploads** (roadmap 6a). |
| F11 | P2 | **Data export / account deletion** (GDPR-style self-service). |

## 8. DevOps & tooling

| # | P | Status | Item |
|---|---|---|---|
| O1 | P0 | ✅ | **No CI gate** — `deploy.yml` built and shipped every push to `main` with no lint/type/test step. → `ci.yml`, deploy `needs: ci`. |
| O2 | P1 | ✅ | **Broken Makefile targets** — `frontend-test` (no `test` script), `lint:css` (missing), `docker-run-backend` (no such service); `backend-install` used pip while Docker uses uv. |
| O3 | P0 | ✅ | **`make docker-clean` deleted the Postgres volume** (`down -v`), and `docker-rebuild-fullstack` depended on it. → Keeps volumes; explicit `docker-nuke` with confirmation. |
| O4 | P1 | ✅ | `scripts/melora-deploy` called `die` before defining it; `start.sh` only stopped uvicorn and exited 0. |
| O5 | P1 | ✅ | Images tagged `:latest` only → no rollback. → Also tagged with commit SHA. |
| O6 | P2 | ✅ | Unpinned `uv:latest`, `NODE_ENV=development` build, no image `HEALTHCHECK`, healthcheck relied on the public OpenAPI schema. → `/api/v1/health`. |
| O7 | P2 | ✅ | Stale `frontend/Dockerfile` + `frontend/nginx.conf` (couldn't build; proxied to a non-existent service). Removed. |
| O8 | P1 | 💡 | **Observability** — health endpoint is done; add Sentry (backend + frontend), structured JSON logs, request IDs, basic Prometheus metrics. |
| O9 | P2 | 💡 | Pre-commit hooks (ruff, prettier, eslint) to catch issues before CI. |
| O10 | P2 | 💡 | Migrations run on API startup — fine for one replica; move to a deploy step before scaling out. |
| O11 | P2 | 💡 | Dependabot / Renovate for Python, npm and GitHub Actions. |
| O12 | P2 | 💡 | A real monorepo root (`pnpm-workspace.yaml` at the repo root) instead of `frontend/` owning the workspace that includes `../libs`. |

## 9. Testing

| # | P | Status | Item |
|---|---|---|---|
| T1 | P1 | 🔧 | **Frontend has zero tests.** → Vitest + Testing Library; regression tests for every player/auth fix above. |
| T2 | P1 | 🔧 | **No tests for the enrichment queues** (recordings, releases). |
| T3 | P1 | 🔧 | Tests reach the real network (YTMusic) — mock at the `integrations/` boundary. |
| T4 | P2 | 💡 | Backend tests run on SQLite while production is Postgres — add a Postgres CI job (service container) for migrations and dialect-specific queries/indexes. |
| T5 | P2 | 💡 | E2E smoke suite (Playwright): login → search → play → skip → playlist CRUD → admin. |
| T6 | P2 | 💡 | Visual regression snapshots for the main pages to guard the token migration and any future redesign. |

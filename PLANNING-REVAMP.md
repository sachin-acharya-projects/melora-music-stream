# PLANNING-REVAMP.md — Melora Web Frontend UI/UX Redesign

> Living plan for the visual redesign of `frontend/`.  
> Status: **Dual-UI wired; Phase 3 + 4a + 4b + 4c batches 1–5 + Phase 4d (global red sweep) done — Phase 5 audit next**  
> Last updated: 2026-09-24  
> Related: route mapper + Capacitor removal + pagination refactor + dual-UI architecture (complete)

---

## 1. Context & goals

### Where we are
- Fastapi-pagination refactor: **done**
- Capacitor removed from `frontend/`: **done**
- Route mapper (`src/routes/index.ts`): **done** — `ACTIVE_UI: "current"`, no basename
- Dual-UI architecture: **wired** — new tree at root, legacy fork at `src/legacy/**`, client switch via `privacy_settings.legacy_ui`
- Three-domain checks green (web typecheck/lint/format/build; backend ruff/mypy/pytest 440; mobile tsc/eslint/prettier)

### What we are doing
Full UI/UX redesign of the web app, using:
- **unslop-ui** — remove AI-default tells, force deliberate choices
- **genjutsu-paint** — brainstorm → theses → design system → page-by-page implement → audit
- **genjutsu-ui-ux** — guidelines/search data (skeletons, a11y, contrast)

### Hard constraints
- Keep brand color **`#ef4444`** (tokenize; stop scattering `red-500/600`)
- **No new dependencies** without explicit user approval (framer-motion + Tailwind 4 only)
- API endpoints, route mapper logic, backend, mobile: **untouched** except theme application points
- Admin is **restyled in the same system** (denser tables), not a separate product
- Light mode stays first-class; dark is the stage
- New visitors default theme: **dark** (confirmed)
- Dual-UI is **same URL + client switch** (confirmed); `ACTIVE_UI` is `"current"` permanently for routing

### Dual-UI architecture (confirmed 2026-09-24)

| Decision | Value |
|----------|-------|
| Default | New UI — missing `legacy_ui` key / `legacy_ui: false` / new user → new tree |
| URL strategy | **Same URL, client switch** — both trees at `/*`; no `/legacy` path prefixes for routing |
| Setting | `user.privacy_settings.legacy_ui` (boolean). `=== true` → legacy tree; else → new tree |
| Backend | Free-form JSON dict; no migration. Default row now includes `"legacy_ui": False` |
| PATCH semantics | `privacy_settings` is **replace-all** — client always sends full merged dict (`authService.updateMe`) |
| OAuth | Callback always lands on `/` (same-URL). Backend `?ui=legacy` / `FRONTEND_LEGACY_PATH` left intact but **unused by client** |

**Layout**

```
frontend/src/
  components/app/app.tsx     # outer shell: theme dark + legacy-ui class, isLoading, branch
  pages/                     # NEW UI tree (active restyle target)
  components/                # NEW UI components + primitives
  legacy/                    # frozen HEAD fork (~70 files) — visual pages + shell
    app.tsx                  # LegacyAppContent (routes/shell; no BrowserRouter/AuthProvider)
    pages/, components/
  hooks|services|types|contexts|utils|routes|config|lib   # SHARED by both trees
```

**Shared (not forked):** hooks, services, types, contexts, utils, routes, config, `lib`, `AuthCallback`, `SharedPlaylist`, `listening-chart`.

**Client switch** (`components/app/app.tsx`):
1. Outer `AppContent` applies `document.documentElement.classList` for `dark` + `legacy-ui`
2. During `isLoading` → spinner
3. `legacyUi ? <LegacyAppContent/> : <NewAppContent/>`

**Legacy CSS scope** (`index.css`): `.legacy-ui` / `.legacy-ui.dark` re-declare pre-redesign oklch tokens + restore HEAD global `*` transitions. Utilities already use `var(--primary)` etc. via `@theme inline`, so no `--color-*` re-declaration needed. Legacy utility classes (`max-w-375/225`, `z-100/1000/5000`) generate from the source scan.

**Toggle:** both `pages/Profile.tsx` and `legacy/pages/Profile.tsx` expose “Use legacy interface” → `updateMe({ privacy_settings: { ...full, legacy_ui } })` → `refreshUser()`.

**nginx / vite:** root serves SPA; `/legacy` → `301 /`, `/legacy/*` → strip-prefix permanent; dev middleware 302s the same way; PWA `start_url: "/"`.

**Routing note:** `routerBasename` is `undefined` (always). `absolutePath()` / `uiBase()` helpers still exist for absolute URLs but default to `ACTIVE_UI = "current"` (no prefix).

---

## 2. Locked brief

| Input | Decision |
|--------|----------|
| References | Mix of **Amazon Music + YouTube Music + Spotify** |
| Brand color | **`#ef4444`** kept, single tokenized ramp |
| Audience | Self-hosted personal use **and** others → product polish |
| Admin | Restyle in same system |
| Stack | React 19, Tailwind 4 (CSS-first), framer-motion, lucide, Geist Variable, shadcn tokens half-adopted |

### Reference mix (deliberate, not averaged)

| Source | Take | Leave |
|--------|------|--------|
| Spotify | Dense horizontal discovery rails, personalized home hierarchy, library-first IA, compact card grids, sticky player | Green accent, stock slate neutrals, left-rail nav |
| YouTube Music | Near-black stage, oversized Now Playing + first-class queue, red play chrome, chip filters | Pure `#ff0000`, video-first chrome |
| Amazon Music | Album/artist hero headers, clear metadata + quality badges, calmer catalog/library pages | Purple/commercial gradients, heavy marketing blocks |

---

## 3. Validated theses (Phase 2 — APPROVED)

### Visual thesis
> Dark-first music stage with a custom cool-charcoal elevation scale and a single tokenized red accent (`#ef4444` ramp) for play, active, and brand — Spotify-dense discovery rails, YouTube Music–scale now-playing/queue chrome, and Amazon Music–style catalog heroes with strict metadata hierarchy; Geist Variable retained as a deliberate dense-UI decision with hard weight/size contrast for titles; 4px-based spacing that tightens in lists and opens in heroes; a small radius scale (6/8/12) where pills are reserved for filters and status only — never everything; light mode stays first-class but secondary.

### Interaction thesis
> Snappy and dry: 120–180ms micro (hover/color/opacity), 220–280ms overlays, 300ms content enter — transform/opacity only; card hover lifts art ≤1.03 with no layout shift; horizontal rails get edge affordances + arrow controls; sticky mini-player and subtly blurring sticky headers; no parallax, no bounce/elastic, no neon glow, no gradient text, no global wildcard transitions, no width/height/top/left animation, all motion behind `prefers-reduced-motion`.

**Status:** Both theses explicitly approved by user.

---

## 4. Baseline audit (unslop scanner + exploration)

### Scanner (`devibe_scan.py` on `frontend/src`)
- **Vibe score: 75 — "STRONG AI-default look"**
- **25 high-severity findings**
- Top: AI purple/indigo (17) — mostly placeholder gradients `from-red-500/20 via-purple-500/20 to-blue-500/20` + admin purple badges
- Cream/serif hits (8) = amber status pills (false positive for "tasteful default")
- Also: pill/radius everywhere, `hover:scale-110`, glassmorphism-lite

**Gate for Phase 5:** high findings → **0**, or `unslop-ignore` with a written reason.

### Codebase pain points (exploration)
1. Brand red **not tokenized** — ~646 `red-*` class hits; `--primary` is neutral
2. `red-500` vs `red-600` vs `ring-red-400` used interchangeably
3. Theme `.dark` applied in **navbar + SharedPlaylist only** — Login never dark; `ToastContainer theme='light'` hardcoded
4. No real primitives — Button/Input/Tabs/EmptyState/SongRow/Pagination missing; song rows duplicated ≥4×
5. `SongSkeleton` is **dead code**; all loads are centered red `Loader2` spinners
6. Container chaos: `max-w-375` / `225` / `4xl` / `6xl` / `2xl` / bare `p-6`; missing `pb-40` on Profile/AlbumDetail/MyAlbums/SharedPlaylist (player overlap)
7. A11y severe: `focus:outline-none` on inputs, `title=` instead of `aria-label`, no dialog `role`/`aria-modal`/focus trap, no reduced-motion guard
8. Global `* { transition: background-color .4s, color .4s, border-color .4s }` in `index.css`
9. shadcn half-adopted (CSS vars + `components.json`, zero registry primitives)
10. Z-index chaos (`z-1000`, `z-5000`, `-z-5000`, …)
11. Duplicate ReorderItems, copy-pasted mobile tab bar in admin-layout
12. `/queue` = download queue vs playback queue naming collision
13. Geist is an unslop "no-choice" default — **retained deliberately** with comment

### Heaviest pages (priority order for risk)
| Lines | File |
|------:|------|
| 1064 | `pages/playlists/playlist-detail.tsx` |
| 835 | `pages/playlists/playlist-collection.tsx` |
| 647 | `pages/NowPlaying.tsx` |
| 616 | `pages/admin/AdminArtists.tsx` |
| 527 | `pages/Artists.tsx` |
| 493 | `pages/Home.tsx` |

---

## 5. Design system (Phase 3 — proposal locked in theses)

**Canonical file:** `frontend/MASTER.md`  
**Code tokens:** `frontend/src/index.css` only (no rogue hex outside; exception: documented intentional values)

### Color

| Role | Dark | Light |
|------|------|-------|
| `--background` | `#0b0b0d` | `#f7f7f8` |
| `--surface-1` | `#141417` | `#ffffff` |
| `--surface-2` | `#1c1c21` | `#f0f0f2` |
| `--surface-3` | `#26262c` | `#e6e6e9` |
| `--foreground` | `#f4f4f5` | `#111113` |
| `--muted-fg` | `#a1a1aa` | `#52525b` (≥4.5:1) |
| `--border` | `#ffffff14` | `#e4e4e7` |
| **`--primary`** | **`#ef4444`** | **`#ef4444`** |
| `--primary-hover` | `#dc2626` | `#dc2626` |
| `--primary-fg` | `#fff` | `#fff` |
| `--primary-soft` | `#ef444426` | `#ef444414` |

- Status (emerald/amber/blue): **admin/bug badges only** — no purple as brand
- Placeholder art: replace red/purple/blue gradient → `surface-3` + soft red glyph or `primary-soft`

### Typography
- **Geist Variable retained** (self-hosted `@fontsource-variable/geist`)
- Document as deliberate: `/* unslop-ignore: dense music UI */` on font token
- Scale: display 40–56 · h1 32 · h2 24 · h3 18–20 · body 15–16 · meta 13 · micro 12
- Weights: 400 body · 500 UI · 600/700 titles · 700–800 hero (tracking `-0.02em`)

### Spacing & containers
- 4px base scale
- Dual density: list rows 12–16 · heroes 40–64
- Containers:
  - `max-w-narrow` **720** — Profile, Notifications, NotificationSettings, forms
  - `max-w-content` **1120** — most pages (replaces `max-w-375`/`225` mix)
  - `max-w-wide` **1440** — NowPlaying, Queue, admin tables
- Always: bottom clearance via safe-area player padding (`pb-safe-player` / equivalent)

### Radius, elevation, z-index, motion
- Radius: `4 / 6 / 8 / 12` + `full` **only** play buttons, avatars, filter/status pills
- Shadows: 3 levels (rest / hover / overlay)
- Z-index: `0·10·20·30·40·50·100 nav ·110 mini-player ·120 modal ·130 toast`
- Motion: `--dur-micro 150ms` · `--dur-ui 220ms` · `--dur-panel 280ms` · ease-out `(0.22,1,0.36,1)`
- **Remove** global `* { transition: … .4s }`
- **Add** `prefers-reduced-motion` → ~0 duration / no transform

---

## 6. Execution plan

### Architecture
- **Dual-UI** — redesign runs in the **new tree** (`src/pages`, `src/components`); legacy tree (`src/legacy/**`) is frozen HEAD
- Same URL; runtime switch = `user.privacy_settings.legacy_ui` (default false → new UI)
- Page batches restyle **only the new tree**; legacy must not import new-tree restyled pages/components (shared infra OK)
- Old “one tree + `/legacy` prefix + flip ACTIVE_UI later” plan is **superseded**

### Phase 3 — Design system
1. Write `frontend/MASTER.md` (full system from §5)
2. Rewrite `index.css` tokens (primary=brand, custom neutrals, radius, motion, z helpers)
3. Delete global element transition; add reduced-motion
4. Apply `.dark` once in `AppContent` (remove duplicates in navbar + SharedPlaylist) — **done**
5. `ToastContainer` theme follows light/dark mode — **done**
6. Gate: typecheck + smoke both themes

### Phase 3 — status
- [x] `frontend/MASTER.md` written
- [x] `index.css` tokens rewritten (brand primary, charcoal surfaces, radius/motion/z, containers)
- [x] Global `* transition` removed; `prefers-reduced-motion` added
- [x] `.dark` once in App; navbar/SharedPlaylist effects removed
- [x] Toast theme follows mode; store default `mode: "dark"`
- [x] Gate: typecheck + lint + build **green (2026-09-24)**

### Phase 4a — Primitives (`src/components/ui/`)
Create: `Button`, `IconButton`, `Input`, `Tabs`, `Badge`, `Card`, `PageHeader`, `EmptyState`, `Skeleton` (+ `SongRowSkeleton`), `Spinner`, `Dialog` (role/aria-modal/focus trap), `Pagination`, `Container`, `SectionHeader` + barrel `index.ts`  
Migrate: `ConfirmationDialog` → Dialog+Button tokens; `ViewToggle` → token active pill  
Gate: lint + typecheck — **green (2026-09-24)**

### Phase 4b — Shell
- `background.tsx` tokenized charcoal grid + mask fade — **done**
- Desktop `Navbar` tokens, z-nav, primary active, aria labels — **done**
- `MobileHeader` tokens — **done**
- New `BottomNav` shared component; `MobileTabBar` + admin-layout deduped — **done**
- `mini-player` tokens, primary play, placeholder gradient killed, aria labels — **done**
- `admin-layout` max-w-wide + primary active + BottomNav — **done**
Gate: typecheck/lint/format/build — **green**

### Phase 4c — Pages (validate after each batch)

| Batch | Pages (NEW tree only) | Status |
|------:|-------|--------|
| **1** | Login, Home, SearchForm, SearchResults, SongSection, song-thumb, song-browser, recently-played-card, NowPlaying + now-playing subcomponents, mini-player, background-wave, admin-thumb, ui/reorder-item | **approved** |
| **2** | Artists, ArtistProfile, ArtistAlbum, ArtistsSuggested, AlbumDetail, MyAlbums, Recommendations + artist-card, youtube-artist-card, artist-section, sort-select, artist-more-info-modal, NotificationSettings | **approved** |
| **3** | Playlists index, playlist-collection, **playlist-detail** (own gate), SharedPlaylist, Queue + playlist-art, usePlaylistMenu, bulk-action-bar, playlist-selector, search/add/collaborators/more-info playlist modals | **approved** |
| **4** | Radio, History, RecentlyPlayed, Stats, Notifications, NotificationSettings, Profile, ReportedBugs + stats-card, listening-chart, bug-reporter labels, avatar | **approved** |
| **5** | Admin shell + AdminDashboard, AdminArtists, AdminSongs, AdminUsers, AdminBugs + admin-modal | **approved** |

#### Batch 1 detail (2026-09-24)
- `Login.tsx` rewritten: tokens, dark-first, Google button, focus-visible ring
- `SearchForm`: Input/Button primitives, aria, suggestion/recent chips tokenized
- `Home.tsx`: hero `text-primary` Melora + `text-foreground`, empty states → `bg-primary-soft`, `max-w-content`
- `SongSection`: header/controls tokens, aria labels, primary View All
- `song-thumb` + `admin-thumb` + `ui/reorder-item`: AI gradient → `bg-primary-soft` / `text-primary`
- `SearchResults`: full token sweep (cards, selection ring, play buttons, rails, favorite heart)
- `song-browser`: input/filters/toggle/empty/pagination tokenized; `title=` → `aria-label`
- `recently-played-card`: card border/hover primary, play button primary
- `NowPlaying`: container `max-w-wide`, art ring primary, controls/tokens, queue tabs, tooltip popover, a11y labels
- `now-playing/*` (reorder-item, lyrics-panel, shortcut-help, queue-item-menu): active tint `bg-primary-soft`, popover tokens, aria labels
- `mini-player`: tokens, primary play, placeholder gradient killed, `z-player`, aria labels
- `background-wave`: `prefers-reduced-motion` static frame
- Note: an over-broad cleanup script briefly collapsed newlines in batch-1 files; recovered by rewrite/restore + pagination API re-align (`page_size`→`size`, notifications/recently-played → cursor). Unapproved batch 2–4 pages restored from git HEAD.
- Residual: brand `red-*` utilities in batch-1 live code = **0** (status/destructive reserved for later).

Gate: typecheck / lint / format / build — **green (2026-09-24)**

#### Batch 2 detail (2026-09-24)
- Pages: Artists, ArtistProfile, ArtistAlbum, ArtistsSuggested, AlbumDetail, MyAlbums, Recommendations — token containers (`max-w-content`), headings/`text-primary`, loaders `text-primary`, a11y labels
- `artist-card`: card/border/primary-soft placeholder + primary YouTube badge
- `youtube-artist-card`: gradient placeholder → `bg-primary-soft`; pill → `bg-primary-soft` / status muted; `aria-label` YouTube badge
- `artist-section`: View All `text-primary`; scroll buttons tokenized + `aria-label` (was `title=`)
- `sort-select`: trigger/list tokens, selected `bg-primary-soft text-primary`, `z-modal`, listbox `aria-label`
- `artist-more-info-modal`: `role=dialog`/`aria-modal`/`aria-label`, close `aria-label`, tokens, `z-modal`
- `NotificationSettings`: container `max-w-narrow`, `text-primary` brand, enabled chip `bg-primary-soft`, `aria-pressed`
- Brand `red-*` residual in batch-2 files = **0**

Gate: typecheck / lint / format / build — **green (2026-09-24)**

#### Batch 3 detail (2026-09-24)
- `Playlists.tsx`: loader `text-primary`, structure intact (routes into collection/detail)
- `playlist-collection`: `max-w-content`, card/tab/select tokens, primary play + selection, `aria-label` icon actions, bulk bar `z-modal`, create/import dialogs surface/focus tokens, status badges keep emerald/public + muted/private + `bg-primary-soft` collaborative
- `playlist-detail` (own gate): `max-w-content`, header/search/sort/pagination/view tokens, grid+list play/queue/download `aria-label`s, import/rename dialogs `z-modal` + surface inputs, follow/primary states `bg-primary-soft`
- `SharedPlaylist`: full rewrite — `max-w-narrow`, `text-primary` loader/empty, `bg-primary` CTA, muted song rows
- `Queue`: full rewrite — `max-w-wide`, primary Play All, destructive Clear via `text-destructive` + ConfirmationDialog, drag handles, download/remove `aria-label`s
- Shared helpers: `playlist-art` placeholder → `bg-primary-soft`/`text-primary`; `usePlaylistMenu`/`bulk-action-bar`/`playlist-selector`/`search-add-modal`/`add-to-playlist-modal`/`collaborators-modal`/`playlist-more-info-modal` tokenized; icon `title=` → `aria-label` (ConfirmationDialog `title` props left as-is)
- Brand `red-*` residual in batch-3 files = **0** (emerald status badges retained)

Gate: typecheck / lint / format / build — **green (2026-09-24)**

#### Batch 4 detail (2026-09-24)
- `Radio`: `max-w-content`, mood/genre/library chips primary tokens, filter input ring focus (killed bare `focus:outline-none`), selected genre `bg-primary`, start/shuffle primary, `transition-colors` (dropped `transition-all` + card translate-lift)
- `History`: `max-w-content`, search ring focus, empty `bg-primary-soft`, row hover `border-primary/40`, queue/download + pagination `aria-label`
- `RecentlyPlayed`: `max-w-content`, empty state primary-soft, pagination `aria-label`
- `Stats`: `max-w-content`, refresh/progress/artwork primary tokens (killed `from-red-*` gradients), section cards `rounded-xl`/`border-border`
- `Notifications`: `max-w-narrow`, unread `border-primary`/`bg-primary`, mark-all primary, pagination tokens
- `Profile`: `max-w-narrow` + `pb-40` + `useTitle`, card/surface tokens (neutral palette → tokens), switch `bg-primary` + `outline-ring`, sign-out `text-destructive`, blue OAuth chip kept as status info
- `ReportedBugs`: `max-w-content`, modal `z-modal` + `role=dialog`/`aria-modal`, close lucide `X` + `aria-label`, list/modal surface tokens, brand icon `bg-primary`
- Shared: `stats-card`/`listening-chart` (`var(--primary)`, `bg-popover` tooltip), `bug-reporter/labels` critical → `bg-destructive/10 text-destructive`, high → amber, low → muted; `avatar` gradient → `bg-primary-soft text-primary`; shell loaders (`app.tsx`, `admin-route`) `text-primary`; `menu-button` danger → `text-destructive`
- Brand `red-*` residual in batch-4 files = **0**

Gate: typecheck / lint / format / build — **green (2026-09-24)**

#### Batch 5 detail (2026-09-24) — Admin
- **AdminDashboard**: loaders → `text-primary`; heading accent → `text-primary`; metric cards → `bg-card border-border`; published/hidden → emerald/amber; featured → `bg-primary-soft text-primary`; plays → primary; active users → primary (was red Shield)
- **AdminArtists**: headings/primary CTAs → primary tokens; filter tabs active → `bg-primary`; featured badge → `bg-primary-soft`; published/hidden → emerald/amber; YouTube source badge → surface (killed red); feature/publish/edit/delete row actions → primary/emerald/destructive; inputs/selects ring focus; modal forms + import/batch CTAs tokenized; pagination → `hover:border-primary/40`
- **AdminSongs**: same shell treatment as Artists; play/feature/publish/edit/delete actions tokenized; import song/playlist CTAs primary; modal forms ring focus
- **AdminUsers**: heading accent primary; admin badge → `bg-primary-soft`; make-admin hover → primary-soft; revoke → primary; reactivate → emerald; deactivate hover → amber; pagination primary hover
- **AdminBugs**: heading accent primary; filter selects ring focus; detail modal `z-modal` + `role=dialog`/`aria-modal`; network status chips → `bg-destructive/10`; delete → `text-destructive`; lightbox → `z-toast`
- **admin-modal**: `z-5000` → `z-modal`; `bg-card border-border`; close `aria-label` + lucide `X` already present
- Brand `red-*` / `purple-*` residual in batch-5 files = **0**

Gate: typecheck / lint / format / build — **green (2026-09-24)**

User approval required after each batch.

### Phase 4d — Sweep — **DONE (2026-09-24), gate green**
- New-tree `red-*` residual = **0** (was 6: `AuthCallback` loader, `ArtistRecentlyPlayed` — full restyle with `EmptyState`/`max-w-content`/primary accents)
- New-tree `purple-*` = **0**; `focus:outline-none` = **0**; `max-w-375/225` = **0**
- `song-skeleton` → `bg-card border-border` + `bg-surface-3` pulse bars
- `menu-button` neutral → `text-foreground hover:bg-surface-2`
- `playlist-selector` duplicate `bg-white` → `bg-popover`
- Floating bars (`bulk-action-bar`, `playlist-collection`) duplicate `bg-white/90` → `bg-popover/90` only
- Card lift hovers `transition-all` → `transition-[transform,box-shadow,border-color]` (artist-card ×2, ArtistProfile, playlist-collection)
- Switch knobs `bg-white` → `bg-foreground`
- `bulk-action-bar` Download `bg-blue-600` → secondary surface
- AdminDashboard plays tile `bg-blue-100` → `bg-primary-soft`
- Kept intentionally: `text-white` on primary/emerald buttons (both themes white-on-solid), photo-overlay whites (`bg-white/20`, `bg-black/*` duration chips), status blue chips (OAuth "You", bug in_progress/medium labels)
- Gate: typecheck / lint / format / build — **green (2026-09-24)**

### Phase 5 — Audit (never skip)
- A11y: focus rings (no bare `focus:outline-none`), `aria-label` on icon buttons, form labels, dialog semantics, contrast **computed** (≥4.5:1 body, ≥3:1 large/UI)
- `python3 …/devibe_scan.py frontend/src` → 0 high or justified `unslop-ignore`
- Full: `pnpm typecheck` · `lint` · `format` · `build` in `frontend/`
- Backend + mobile: unchanged (spot-check only if needed)
- Report format: checked items **with evidence** + handoff block (DevTools 60fps, viewports 375/768/1024/1440, OS reduce-motion) marked **UNVERIFIED** for user to run

---

## 7. File map (hotspots)

| Area | Paths |
|------|-------|
| Tokens / system | `frontend/src/index.css` (incl. `.legacy-ui` overrides), `frontend/MASTER.md` |
| Dual-UI switch | `components/app/app.tsx`, `legacy/app.tsx`, `pages/Profile.tsx` + `legacy/pages/Profile.tsx`, `services/auth.service.ts` (`updateMe`) |
| Legacy fork | `frontend/src/legacy/**` (~70 files; frozen HEAD + import rewrites) |
| Shared infra | `hooks/`, `services/`, `types/`, `contexts/`, `utils/`, `routes/`, `config/`, `lib/` |
| Shell (NEW) | `components/app/app.tsx`, `navbar/navbar.tsx`, `mobile-nav/*`, `admin/admin-layout.tsx`, `background/background.tsx` |
| Shell (LEGACY) | `legacy/components/{navbar,mobile-nav,background,audio-player}/*` |
| Player | `components/audio-player/{audio-player,mini-player}.tsx`, `pages/NowPlaying.tsx`, `pages/Queue.tsx` |
| Primitives | `components/ui/*` (NEW tree only — legacy must not import these restyled primitives) |
| Heaviest pages | `pages/playlists/*`, `pages/admin/*`, `pages/Artists.tsx`, `pages/Home.tsx` |
| Theme | `app.tsx` (dark + legacy-ui class once), `hooks/useTheme.ts` |

---

## 8. Risks & mitigations

| Risk | Mitigation |
|------|------------|
| ~150+ file red-sweep churn | Isolate in Phase 4d; keep diffs reviewable |
| `playlist-detail.tsx` complexity | Dedicated batch gate |
| Light mode regression | Every batch checks both themes |
| Surprise theme flip for users | Honor persisted `theme-storage`; only **new** visitors default dark |
| Scope creep into backend/API | Out of scope; mapper/endpoints frozen |
| New deps creeping in | Forbidden without user OK |

---

## 9. Explicit non-goals
- No Capacitor / mobile app redesign (mobile RN app separate)
- No backend visual/API changes (dual-UI only adds default `legacy_ui: false` key)
- No `/legacy` path-based routing (superseded by same-URL client switch)
- No npm publishes (`@native-blur` 1.0.0-test.3 still pending separately)

---

## 10. Definition of done
- [ ] `MASTER.md` exists and matches shipped tokens
- [ ] Brand red only via tokens (no scattered `red-500/600` for brand role)
- [ ] Primitives extracted; song rows / empty states / pagination not copy-pasted
- [ ] Shell (nav/tabs/player/background) uses system; theme applied once; toasts themed
- [ ] All page batches approved by user
- [ ] Admin restyled in-system
- [ ] A11y pass (focus, aria, contrast, reduced-motion)
- [ ] `devibe_scan` high = 0 or documented ignores
- [ ] `frontend`: typecheck, lint, format, build all green
- [ ] Dual-UI smoke: toggle works both directions; `/legacy/*` redirects to root
- [ ] Optional: user runs DevTools/viewport/reduce-motion handoff checks

---

## 11. Open confirmations
1. New-visitor default theme = **dark** — **confirmed 2026-09-24**
2. Preview mode after plan-mode lift: artifact HTML (recommended) vs live throwaway route vs inline
3. Phase 5 audit remaining after page batches (a11y, `devibe_scan.py` high=0, MASTER.md conformance)

---

## 12. Session decisions log
| Date | Decision |
|------|----------|
| 2026-09-24 | Route mapper complete; redesign brief = Amazon+YTM+Spotify mix |
| 2026-09-24 | Keep `#ef4444`; audience self-hosted+public; admin restyle |
| 2026-09-24 | Visual + interaction theses **approved** |
| 2026-09-24 | Full execution plan (Phases 3–5) approved; PLANNING-REVAMP.md requested before start |
| 2026-09-24 | Default theme for new visitors = **dark**; proceed with implementation |
| 2026-09-24 | Phase 3 done: MASTER.md + index.css tokens + theme-once + reduced-motion; gate green |
| 2026-09-24 | Phase 4a done: primitives + ConfirmationDialog/ViewToggle migration; gate green |
| 2026-09-24 | Phase 4b done: shell (background, navbar, mobile, BottomNav dedupe, mini-player, admin-layout); gate green |
| 2026-09-24 | Phase 4c batch 1 done: Login, Home, SearchForm, SongSection, song-thumb, SearchResults, song-browser, recently-played-card, NowPlaying + now-playing/*, mini-player, background-wave, admin-thumb, ui/reorder-item; brand red residual 0; gate green; **approved** |
| 2026-09-24 | **Dual-UI confirmed:** default = new UI; same-URL client switch via `privacy_settings.legacy_ui` |
| 2026-09-24 | Dual-UI wired: legacy fork (~70 files), app branch, `.legacy-ui` tokens, Profile toggles, nginx/vite strip `/legacy`, `ACTIVE_UI="current"`; typecheck/lint/format/build **green** |
| 2026-09-24 | Phase 4c batch 2 done: Artists*, AlbumDetail, MyAlbums, Recommendations, artist-card/youtube-artist-card, artist-section, sort-select, artist-more-info-modal, NotificationSettings; brand red residual 0 in batch files; gate green; **approved** |
| 2026-09-24 | Phase 4c batch 3 done: Playlists, playlist-collection, playlist-detail (own gate), SharedPlaylist, Queue + playlist helpers (art, menu, bulk-bar, selector, playlist modals); brand red residual 0; gate green; **approved** |
| 2026-09-24 | Phase 4c batch 4 done: Radio, History, RecentlyPlayed, Stats, Notifications, Profile, ReportedBugs + stats-card, listening-chart, bug labels, avatar, shell loaders; brand red residual 0; gate green; **approved** |
| 2026-09-24 | Phase 4c batch 5 done: AdminDashboard, AdminArtists, AdminSongs, AdminUsers, AdminBugs + admin-modal (layout/thumb/route already tokenized); brand red/purple residual 0; gate green; **approved** |
| 2026-09-24 | Phase 4d sweep done: new-tree red/purple/focus:outline-none/max-w-375 = 0; AuthCallback loader fixed; ArtistRecentlyPlayed full restyle (missed batch); skeleton/menu/selector/floating-bars/card-lift/switch-knob token sweeps; blue-600 download → secondary; gate green |

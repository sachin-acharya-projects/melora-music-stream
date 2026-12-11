# Melora Design System

The rules every UI change follows. Tokens live in `frontend/src/index.css`;
components never hardcode brand, surface or text colors, z-indexes or
magic layout numbers.

> **Current vs future.** The tokens below resolve to the colors the app
> uses today (Tailwind `red` brand on `gray` neutrals), so adopting them
> changes nothing visually. A full visual redesign (dark-first stage,
> Spotify / YouTube Music / Amazon Music reference mix, Geist type scale) was
> designed in the old checkout and is preserved on branch
> `wip/ui-revamp-unreviewed` (`frontend/MASTER.md`). Because every color now
> goes through tokens, that redesign mostly becomes a change of token values.

## 1. Color tokens

| Role | Token (Tailwind class) | Use |
|---|---|---|
| Brand | `primary` (`bg-primary`, `text-primary`, `border-primary`, `ring-primary`) | Play buttons, active nav, primary actions, links |
| Brand hover | `primary-hover` | Hover/active step on primary fills |
| On brand | `primary-foreground` | Text/icons on primary fills |
| Brand soft | `primary-soft` | Selected rows, soft fills, empty-state circles |
| Page | `background` / `foreground` | App background and body text |
| Raised surfaces | `surface-1` (cards, menus) · `surface-2` (hover, inputs) · `surface-3` (chips, tracks, placeholders) | Elevation without heavy shadows |
| Secondary text | `muted-foreground` | Meta lines, captions |
| Lines | `border`, `input` | Dividers, input outlines |
| Status | `destructive`, plus semantic success / warning / info | Errors, admin badges — never as brand |

**Never** use raw `red-*` for brand roles or `gray-*` / `neutral-*` for
surfaces and text. Light and dark mode are both first-class: each token is
defined for both.

## 2. Z-index scale

| Layer | Value |
|---|---|
| content | 0 |
| sticky chrome (navbar, mobile tab bar) | 100 |
| mini-player | 110 |
| modal / dialog / dropdown overlay | 120 |
| toast | 130 |
| decorative background | negative |

No other z-index values. A modal must always sit above the navbar and player.

## 3. Layout

- 4 px spacing base. Lists/toolbars 12–16 px; page sections 40–64 px.
- Containers: narrow 720 px (forms, settings, notifications) · content
  1120 px (default pages) · wide 1440 px (now playing, queue, admin tables).
- **Player clearance**: pages reserve bottom space via the player-clearance
  token, not ad-hoc `pb-44` / `bottom-28`.

## 4. Radius

sm 4 px (inputs, badges) · md 6 px (buttons) · lg 8 px (cards, menus) ·
xl 12 px (large cards, modals) · full **only** for play buttons, avatars and
filter/status pills.

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-micro` | 150 ms | hover color/opacity |
| `--dur-ui` | 220 ms | tabs, small expands |
| `--dur-panel` | 280 ms | modals, drawers |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | default easing |

- Animate `transform` / `opacity` only — never width/height/top/left/margin.
- Card hover: artwork `scale(1.03)` max, no layout shift.
- No bounce, elastic, glow, gradient text or parallax.
- No global `* { transition }`; components opt in.
- Everything respects `prefers-reduced-motion` (CSS media query **and**
  framer-motion via `<MotionConfig reducedMotion="user">`).

## 6. Components

**Five interactive states, always:** default · hover · focus-visible ·
active · disabled. Focus is a visible `ring-2 ring-primary` — never a bare
`focus:outline-none`.

**Primitives** (`frontend/src/shared/ui`): `Button` (primary / secondary /
ghost / destructive) · `IconButton` (`aria-label` required) · `Input` ·
`Tabs` · `Badge` · `Card` · `PageHeader` · `SectionHeader` · `Container` ·
`Dialog` · `DropdownMenu` · `SongRow` · `Pagination` · `Skeleton` ·
`EmptyState` · `QueryState` · `Spinner`.

**Patterns**

- **Dialog**: `role="dialog"`, `aria-modal`, labelled by its title, focus
  trapped while open and restored on close, closes on Esc and on backdrop
  click (backdrop is not the only way to close).
- **SongRow**: one component with `list`, `grid` and `reorderable` variants
  for every song list (search, browse, album, playlist, queue, history).
- **QueryState**: loading → `Skeleton`; error → message + Retry; empty →
  `EmptyState` (soft brand circle + icon + title + body + optional action).
  Spinners only for blocking waits longer than ~300 ms.
- **Pagination**: one control for History, Stats, Notifications, admin tables.
- **Clickable things are buttons or links.** No `div onClick`; overlays that
  close on click also close on Esc.
- **Icons**: lucide only, no emoji icons.

## 7. Theming

- The `dark` class is applied once, on `<html>`, by the app shell.
- Persisted theme choice wins; otherwise follow the system preference.
- Toasts follow the active theme.
- Contrast: body text ≥ 4.5:1, large text and UI glyphs ≥ 3:1 in both modes.

## 8. Review checklist

- [ ] No raw brand/surface/text color utilities; no hex in components
- [ ] Only z-index tokens
- [ ] Focus visible on every interactive element; keyboard-only flow works
- [ ] Reduced motion honoured
- [ ] Loading, error and empty states present
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` green

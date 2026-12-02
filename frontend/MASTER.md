# Melora Design System — MASTER.md

> Single source of truth for the web redesign.  
> Theses (approved): dark-first stage · Amazon Music + YouTube Music + Spotify mix · brand `#ef4444` · snappy/dry motion.  
> Code tokens live in `frontend/src/index.css`. **No magic numbers in components.**

---

## 1. Color

### Brand
| Token | Value | Use |
|-------|-------|-----|
| `--primary` | `#ef4444` | Play, active nav, primary buttons, links, brand accents |
| `--primary-hover` | `#dc2626` | Hover/active step on primary fills |
| `--primary-fg` | `#ffffff` | Text/icons on primary fills |
| `--primary-soft` | `#ef444426` dark / `#ef444414` light | Soft fills, empty-state circles, selected row tint |
| `--ring` | brand-tinted | Focus ring only |

**Never** use raw `red-500`/`red-600` utilities for brand roles — use `bg-primary`, `text-primary`, `border-primary`, `ring-primary`, `bg-primary-soft`.

### Surfaces (elevation scale)
| Token | Dark | Light | Role |
|-------|------|-------|------|
| `--background` | `#0b0b0d` | `#f7f7f8` | Page stage |
| `--surface-1` (`--card` / `--popover`) | `#141417` | `#ffffff` | Cards, menus |
| `--surface-2` (`--secondary`) | `#1c1c21` | `#f0f0f2` | Hover raise, inputs raised |
| `--surface-3` (`--muted` / `--accent`) | `#26262c` | `#e6e6e9` | Chips, tracks, placeholders |

### Text & chrome
| Token | Dark | Light |
|-------|------|-------|
| `--foreground` | `#f4f4f5` | `#111113` |
| `--muted-foreground` | `#a1a1aa` | `#52525b` |
| `--border` | `#ffffff14` | `#e4e4e7` |
| `--input` | `#ffffff20` | `#e4e4e7` |

### Status (admin / bugs only — not brand)
- Success: emerald · Warning: amber · Info: blue · Danger: `--destructive` (near brand red)
- **No purple as brand.** Admin “featured” badges use primary-soft + primary text, not purple.

### Placeholder art
`bg-surface-3` + soft primary glyph or `bg-primary-soft` monochrome — **never** red→purple→blue gradients.

### Charts
Re-map `--chart-1..5` off brand + cool neutrals (drop indigo stock).

---

## 2. Typography

- **Family:** Geist Variable (`@fontsource-variable/geist`) — deliberate for dense music UI  
  `/* unslop-ignore: dense music UI */`
- **Scale:** display 40–56 · h1 32 · h2 24 · h3 18–20 · body 15–16 · meta 13 · micro 12  
- **Weights:** 400 body · 500 UI labels · 600/700 titles · 700–800 hero (`tracking-tight` / `-0.02em`)
- Headings: high contrast weight/size; avoid mid-gray titles on dark.

---

## 3. Spacing & layout

- **Base unit:** 4px (`1=0.25rem` …)
- **Density:** list/toolbars `12–16px` · heroes/sections `40–64px`
- **Containers:**
  - `max-w-narrow` = **720px** — Profile, Notifications, settings, forms
  - `max-w-content` = **1120px** — default pages (replaces ad-hoc `max-w-375`/`225`)
  - `max-w-wide` = **1440px** — NowPlaying, Queue, admin tables
- **Player clearance:** always reserve bottom space when authenticated + mini-player (`pb-safe-player` / page `pb-40` pattern until shell centralized).

---

## 4. Radius

| Step | Value | Use |
|------|-------|-----|
| sm | 4px | Inputs, badges, compact controls |
| md | 6px | Buttons, small cards |
| lg | 8px | Cards, menus |
| xl | 12px | Large cards, modals, heroes |
| full | 9999px | **Only:** play buttons, avatars, filter/status pills |

Pills are rationed — not every button/label is a pill.

---

## 5. Elevation & z-index

**Shadows:** three levels — rest (card), hover (lift), overlay (modal/menu). Prefer border + surface step over heavy shadow on dark.

**Z-index scale:**
| Layer | Token / value |
|-------|----------------|
| content | 0 |
| sticky chrome | 100 (nav) |
| mini-player | 110 |
| modal / dialog | 120 |
| toast | 130 |
| background grid | negative (behind content) |

No `z-1000` / `z-5000` outside this scale.

---

## 6. Motion

| Token | Value | Use |
|-------|-------|-----|
| `--dur-micro` | 150ms | Hover color/opacity |
| `--dur-ui` | 220ms | Tabs, small expands |
| `--dur-panel` | 280ms | Modals, drawers |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Default |

**Rules (interaction thesis):**
- transform/opacity only — never animate width/height/top/left/margin/padding
- Card hover: art `scale(1.03)` max, no layout shift
- No bounce, elastic, neon glow, gradient text, parallax
- No global `* { transition }` — components opt in with `transition-colors` etc.
- All motion respects `prefers-reduced-motion` (durations → ~0)

---

## 7. Components

### Interactive states (mandatory five)
default · hover · focus-visible · active · disabled  

Focus: visible ring (`ring-2 ring-primary ring-offset-*`) — **never** bare `focus:outline-none`.

### Primitives (Phase 4a)
`Button` (primary/secondary/ghost/destructive) · `IconButton` (aria-label required) · `Input` · `Tabs` · `Badge` · `Card` · `PageHeader` · `EmptyState` · `Skeleton` · `Spinner` · `Dialog` (role=dialog, aria-modal, focus trap) · `DropdownMenu` · `Pagination` · `SongRow` · `Container` · `SectionHeader`

### Patterns
- **EmptyState:** one component — soft primary circle + icon + title + body (+ optional CTA)
- **Loading:** skeletons for content; spinner only for global/blocking waits >300ms
- **Song row:** single `SongRow` (grid/list variants) — not 4 copies
- **Pagination:** one control for History / Stats / Notifications / etc.

---

## 8. Theming

- Default mode for **new visitors:** **dark** (store default `mode: "dark"`)
- Persisted `theme-storage.mode` wins when present
- `.dark` applied **once** on `document.documentElement` from `AppContent` (not navbar/page)
- Toast theme follows mode
- Light mode is first-class: same structure, light surfaces, contrast ≥4.5:1 body

---

## 9. Reference mix (locked)

| Source | Take |
|--------|------|
| Spotify | Discovery rails, home hierarchy, compact grids, sticky player |
| YouTube Music | Near-black stage, oversized now-playing, first-class queue, chip filters |
| Amazon Music | Catalog heroes, metadata clarity, calmer library pages |

---

## 10. Anti-goals (unslop)

- No AI purple/indigo primary · No cream+sage+serif “tasteful default”  
- No default shadcn slate card look (themed surfaces above)  
- No emoji icons (lucide SVG only)  
- No layout-shifting hover scales · No glow/neon  
- Geist is intentional (documented), not autopilot  

---

## 11. Audit gate (Phase 5)

- [ ] `devibe_scan.py frontend/src` → 0 high or `unslop-ignore` + reason  
- [ ] Contrast computed ≥4.5:1 / ≥3:1  
- [ ] Focus visible everywhere · reduced-motion works  
- [ ] Brand color only via tokens  
- [ ] typecheck / lint / format / build green  

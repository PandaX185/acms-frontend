# ACMS — Responsive Design + PWA Support

**Date:** 2026-08-01
**Status:** Brainstorm (accepted) — awaiting go-ahead before implementation
**Repo:** `acms-frontend` (Next.js 16 + React 19 + Tailwind v4 + shadcn/ui + next-intl + zustand + TanStack Query)

---

## Current State Audit

### Responsive
- Layout is desktop-first: fixed `w-64` sidebar + `h-16` header + `flex h-screen` — no mobile navigation (no hamburger/drawer/bottom nav)
- Forms use `grid-cols-2` with no `sm:`/`md:` variants → cramped at 375px
- **Calendar is the biggest problem**: `grid-cols-7` with `min-h-[100px]` cells → ~50px per cell on phone; lecture cards unreadable
- No responsive breakpoints in admin pages (`sm:`/`md:` basically absent in app code)
- Login page + dialogs need a pass (probably OK-ish)
- RTL/i18n already handled well (icons swap, next-intl) — carries over

### PWA
- Nothing exists: no manifest, no service worker, no icons beyond `logo.svg`, no theme-color
- `next-pwa` is deprecated → use **Serwist** (`@serwist/next`)

---

## Option A — Responsive: Incremental Polish (recommended)

No architecture change, systematic passes:

1. **Mobile nav** — sidebar becomes a `Sheet`/drawer + hamburger in header (shadcn pieces exist); header compresses on mobile
2. **Grids** — `grid-cols-1 sm:grid-cols-2` on all forms; responsive columns for stats cards
3. **Calendar — the crux, 3 sub-options:**
   - **A1:** horizontal scroll (`min-w-[700px]` on grid) — ~20 min, meh UX
   - **A2:** week view on mobile (day strip + lecture list) — medium effort
   - **A3:** compressed month grid + lean on the **existing day-detail panel** as primary mobile surface — recommended, reuses built work
4. **Dialogs** — cap `max-w` + full-width on mobile

## Option B — Calendar-First Mobile Redesign

Mobile as first-class surface: month mini-grid on top, day list below, tap → detail. Better UX, more effort. A2/A3 are essentially this.

---

## PWA Plan (Serwist)

1. `@serwist/next` + `manifest.json` (name, icons 192/512 + maskable, theme-color) — installable on Android/iOS
2. App-shell precache → app loads offline (login screen cached)
3. Runtime caching for API: **network-first with cache fallback** (stale-while-revalidate). Cache GETs only — be careful with auth tokens
4. iOS specifics: `apple-mobile-web-app-capable`, apple touch icon
5. **Skip push notifications for now** — realtime removed from backend; push would need web-push + VAPID. Future step.

---

## Trade-offs / Decisions

- **Offline scope:** "view cached data, not edit" — full offline CRUD is a rabbit hole (auth, conflicts, sync). Admin tools rarely need offline editing
- **PWA + auth:** installable shell is fine; logged-out offline user sees login screen
- **Effort estimate:**
  - Responsive Option A ≈ 1–2 focused sessions
  - PWA shell ≈ half a day
  - Calendar mobile view = the wildcard

---

## Recommendation

**A3 (compressed month + day-detail as mobile surface) + full responsive pass, then Serwist PWA shell with network-first caching.** Push notifications later if realtime ever returns.

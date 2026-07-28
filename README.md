# ACMS Frontend

**Academy Course Management System** — A bilingual (Arabic/English) web application for managing academic courses, lectures, instructor availability, and rescheduling workflows.

Built with [Next.js 16](https://nextjs.org/), [Tailwind CSS 4](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/), and [TanStack Query](https://tanstack.com/query).

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Pages & Routes](#pages--routes)
- [Role System](#role-system)
- [Internationalization](#internationalization)
- [Component Library](#component-library)
- [Makefile Commands](#makefile-commands)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 + tw-animate-css |
| UI Components | shadcn/ui (Base UI primitives) |
| Icons | Lucide React |
| State / Data | TanStack Query 5 + Zustand |
| Internationalization | next-intl 4 (bilingual) |
| API Client | Custom fetch-based client with JWT refresh |
| Forms | Native HTML + shadcn components |

---

## Architecture

```
Browser → Next.js (App Router) → API Proxy (/api/* → backend:8080)
```

- **App Router** with `[locale]` segment for i18n routing
- **API Proxy** via Next.js rewrites — `/api/*` routes to the backend at `localhost:8080`
- **Server-side rendering** with client-side hydration for interactive pages
- **Role-based layouts** — separate admin and instructor layouts with distinct sidebars
- **JWT auth** stored in Zustand (persisted to localStorage), auto-refresh on 401

### Data Flow

```
Pages → TanStack Query → api.ts client → Next.js Rewrite → NestJS Backend → PostgreSQL
```

Mutations invalidate relevant query keys, keeping the UI in sync without manual refetching.

---

## Getting Started

### Prerequisites

- Node.js 22+
- The ACMS backend running (see [acms-backend](../acms-backend))

### Quick Setup

```bash
# Clone & enter
cd acms-frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The app will be available at `http://localhost:3000`.

> ⚠️ The backend must be running on port 8080 (or update `.env.local`). The frontend proxies `/api/*` requests to the backend.

### Production Build

```bash
make build    # or: npm run build
make start    # or: npm run start (runs on port 3000)
```

---

## Pages & Routes

### Public

| Route | Description |
|-------|-------------|
| `/{locale}/login` | Login page |

### Admin (`/{locale}/admin/*`)

| Route | Description |
|-------|-------------|
| `/availability` | Calendar view of all lectures (instructor selector) |
| `/courses` | Course offerings list — assign/unassign instructors |
| `/courses/:id` | Course detail — add/bulk-generate/manage lectures |
| `/subjects` | Subject CRUD |
| `/users` | User CRUD (admin/instructor accounts) |
| `/reschedule` | Reschedule request inbox — review + approve/reject |

### Instructor (`/{locale}/instructor/*`)

| Route | Description |
|-------|-------------|
| `/availability` | Personal calendar view — reschedule requests, complete lectures |
| `/courses` | Read-only view of assigned courses |

---

## Role System

Two roles with distinct capabilities:

**Admin**
- Full CRUD on subjects, courses, lectures, users
- Can view any instructor's availability calendar
- Can directly reschedule lectures
- Can assign/unassign instructors to courses
- **Cannot** mark lectures as completed for other instructors

**Instructor**
- Read-only access to assigned courses
- Personal calendar view
- Can submit reschedule requests (pending admin approval)
- Can mark own lectures as completed

---

## Internationalization

The app supports **Arabic** and **English** (RTL-aware).

- Locale is determined by the URL path segment: `/en/*` or `/ar/*`
- Translations live in `src/i18n/messages/{locale}.json`
- Uses `next-intl` for message resolution, pluralization, and ICU syntax
- The calendar component renders Arabic month/day names when `locale` is `ar`
- Layout direction (LTR/RTL) is handled by Tailwind / CSS

---

## Component Library

### Custom Components

| Component | Location | Description |
|-----------|----------|-------------|
| `Sidebar` | `components/layout/sidebar.tsx` | Role-based navigation sidebar |
| `Header` | `components/layout/header.tsx` | Top bar with user info |
| `AuthGuard` | `components/layout/auth-guard.tsx` | Route protection |
| `AvailabilityCalendar` | `components/availability-calendar.tsx` | Monthly calendar grid with lecture cards, day detail panel, reschedule dialog |

### shadcn/ui Components

Buttons, inputs, dialogs, selects, badges, cards, labels, textareas, and more — all from `components/ui/*`.

---

## Makefile Commands

```bash
make setup      # Install dependencies
make dev        # Start dev server
make build      # Production build
make start      # Start production server
make stop       # Kill dev/prod processes
make lint       # Lint
make test       # Run tests (placeholder)
make clean      # Remove .next + node_modules, reinstall
make typecheck  # Type-check without building (tsc --noEmit)
```

---

## Project Structure

```
src/
├── app/
│   ├── [locale]/                     # Locale-routed pages
│   │   ├── login/page.tsx            # Login page
│   │   ├── admin/
│   │   │   ├── layout.tsx            # Admin layout (sidebar + header)
│   │   │   ├── availability/page.tsx # Calendar view
│   │   │   ├── courses/
│   │   │   │   ├── page.tsx          # Course listings
│   │   │   │   └── [id]/page.tsx     # Course detail + lectures
│   │   │   ├── subjects/page.tsx     # Subject CRUD
│   │   │   ├── users/page.tsx        # User CRUD
│   │   │   └── reschedule/page.tsx   # Reschedule request inbox
│   │   ├── instructor/
│   │   │   ├── layout.tsx            # Instructor layout
│   │   │   ├── availability/page.tsx # Personal calendar
│   │   │   └── courses/page.tsx      # Read-only courses
│   │   └── page.tsx                  # Root redirect
│   ├── layout.tsx                    # Root layout
│   └── page.tsx                      # Entry (redirects to /en/login)
├── components/
│   ├── layout/
│   │   ├── sidebar.tsx               # Navigation sidebar
│   │   ├── header.tsx                # Top header bar
│   │   └── auth-guard.tsx            # Auth route guard
│   ├── ui/                           # shadcn/ui primitives
│   └── availability-calendar.tsx     # Calendar widget
├── i18n/
│   ├── request.ts                    # next-intl request config
│   └── messages/
│       ├── en.json                   # English translations
│       └── ar.json                   # Arabic translations
├── lib/
│   └── api.ts                        # HTTP client with JWT refresh
└── stores/
    └── auth.store.ts                 # Zustand auth store
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000/api/v1` | Backend API URL (for client-side calls) |

> The Next.js proxy (`next.config.ts`) rewrites `/api/*` to `http://localhost:8080/api/*` for server-side requests.

---

## Related

- [acms-backend](../acms-backend) — the API server

---

## License

MIT

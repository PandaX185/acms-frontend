# ACMS Frontend — Academy Management Portal

Bilingual (Arabic/English) web portal for **ACMS**. Admins manage the academy's subjects, course offerings, lecture schedule, and reschedule inbox; instructors work from a personal calendar, complete their lectures, and request reschedules.

**Live:** [acms-frontend-two.vercel.app](https://acms-frontend-two.vercel.app)

## At a glance

| | |
|---|---|
| **Pages** | 11 routes — login, 6 admin screens, 2 instructor screens, redirects |
| **Languages** | Arabic and English, 142 UI strings per locale, RTL-aware calendar and layout |
| **Roles** | Admin and instructor layouts with separate navigation and permissions |
| **Installable** | PWA with web app manifest and service worker (Serwist) |
| **Offline reads** | GET responses from `/api/v1` cached network-first (up to 100 entries, 7 days); auth endpoints are never cached |
| **Data layer** | TanStack Query with cache invalidation on mutations, typed fetch client with automatic JWT refresh |

## Features

- **Authentication** — bilingual login page, Zustand auth store persisted to local storage, route guard, and a fetch client that refreshes expired access tokens once and retries queued requests.
- **Admin — subjects** — create, edit, archive/unarchive, and delete subjects.
- **Admin — course offerings** — list and filter offerings, create and edit, assign or unassign an instructor, open a course to manage its lectures.
- **Admin — lectures** — add individual lectures, bulk-generate a term from a schedule, reschedule or edit lecture date/time/status, and delete lectures.
- **Admin — availability calendar** — monthly calendar for any instructor with lecture cards, a day detail panel, and a reschedule dialog.
- **Admin — reschedule inbox** — review instructor requests and approve or reject them with notes; approving updates the schedule on the backend.
- **Instructor — personal calendar** — monthly view of assigned lectures, submit reschedule requests, and mark lectures as completed.
- **Instructor — courses** — read-only view of assigned course offerings.
- **Admin — users** — create, edit, and remove admin and instructor accounts, with pagination.
- **Bilingual RTL UI** — complete Arabic and English messages via `next-intl`; the calendar renders Arabic month and day names under `/ar`, and layout direction switches per locale.
- **PWA** — installable standalone app with icons and theme color; service worker precaches the app shell and caches GET API data for offline viewing.

## Routes

| Route | Access |
|---|---|
| `/{locale}/login` | Public |
| `/{locale}/admin/courses`, `/{locale}/admin/courses/[id]` | Admin |
| `/{locale}/admin/subjects` | Admin |
| `/{locale}/admin/users` | Admin |
| `/{locale}/admin/availability` | Admin |
| `/{locale}/admin/reschedule` | Admin |
| `/{locale}/instructor/courses` | Instructor |
| `/{locale}/instructor/availability` | Instructor |

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript 5 |
| Data fetching | TanStack Query 5 + custom fetch client with JWT refresh |
| State | Zustand (persisted auth) |
| Styling | Tailwind CSS 4, shadcn/ui (Base UI primitives), Lucide icons |
| Internationalization | next-intl 4 (Arabic/English, RTL) |
| PWA | Serwist (`@serwist/turbopack`) |
| Tooling | ESLint, Makefile, Vercel-ready build |

## Quick start

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`. Set `NEXT_PUBLIC_API_URL` to the ACMS backend's `/api/v1` base URL (defaults to `http://localhost:3000/api/v1`). Start the backend from [acms-backend](https://github.com/PandaX185/acms-backend).

```bash
npm run build && npm run start
npm run lint
```

Makefile shortcuts: `make setup`, `make dev`, `make build`, `make start`, `make typecheck`, `make lint`, `make clean`.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000/api/v1` | Backend API base URL |

## Project layout

```
src/
├── app/
│   ├── [locale]/              # Localized pages
│   │   ├── login/
│   │   ├── admin/             # layout, availability, courses, subjects, users, reschedule
│   │   └── instructor/        # layout, availability, courses
│   ├── manifest.ts            # PWA manifest
│   └── sw.ts                  # Serwist service worker
├── components/
│   ├── availability-calendar.tsx
│   ├── layout/                # Sidebar, header, auth guard, providers
│   └── ui/                    # shadcn/ui primitives
├── i18n/                      # Request config and messages/{en,ar}.json
├── lib/api.ts                 # Typed API client with token refresh
└── stores/auth.store.ts       # Persisted auth state
```

## Related

- [acms-backend](https://github.com/PandaX185/acms-backend) — NestJS API with PostgreSQL and Drizzle ORM.

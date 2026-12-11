# LifeTrack

A personal career & life command center: track **opportunities**, **learning**, **future plans** and **goals** — every one with interactive checklists that drive progress automatically.

```
lifetrack/
├── client/   React + TS + Vite + Tailwind + Recharts + Lucide + Axios + Firebase Auth
└── server/   Node + Express + TS + Mongoose (MongoDB) + Firebase Admin
```

## Quick preview (no setup)

```bash
cd client
npm install
npm run dev        # http://localhost:5173
```

With no Firebase keys the app runs in **Demo mode**: any email/password signs you in, realistic seed data is
loaded, and everything is stored in your browser's localStorage. Great for exploring the UX.

## Full stack

### 1. MongoDB
Run MongoDB locally or use Atlas, then:

```bash
cd server
cp .env.example .env     # set MONGODB_URI and Firebase credentials
npm install
npm run dev              # http://localhost:5000
```

For local development without a Firebase service account you can set `AUTH_DISABLED=true`
(the API then treats every request as the user `dev-user`). **Never use this in production.**

### 2. Firebase Authentication
1. Create a Firebase project → Authentication → enable **Email/Password**.
2. Project settings → *Your apps* → add a Web app and copy the config into `client/.env`
   (see `client/.env.example`).
3. Project settings → *Service accounts* → generate a private key. Put the JSON on one line in
   `server/.env` as `FIREBASE_SERVICE_ACCOUNT=...`.

### 3. Client

```bash
cd client
cp .env.example .env     # fill VITE_FIREBASE_*
npm run dev              # /api is proxied to :5000
```

On a new real account the dashboard offers a **Load demo data** button to seed sample content.

## Features

| Area | Highlights |
| --- | --- |
| Dashboard | Metric cards, **Action Needed** checklist (tick items right from the dashboard), application funnel, milestone feed |
| Opportunities | Kanban with drag-and-drop status changes, sortable/filterable table, per-opportunity step checklist. Finishing every step on an *Interested* item auto-promotes it to *Applied* |
| Learning | Module checklist; ticking a module recalculates the progress bar and status (Not Started → In Progress → Completed) |
| Plans & Goals | Monthly roadmap with one-click completion (animated strike-through), goals with milestone checkboxes and progress rings |
| Calendar | Unified month view of deadlines, interviews, target dates and reminders; mark complete from the detail modal |
| Analytics | Funnel conversion, checklist completion, learning progress, pipeline mix (Recharts) |
| Productivity | `Ctrl/Cmd+K` command palette across all modules, quick-add modal (`N`), toasts, skeletons, empty states, dark mode |

## API

All routes are under `/api`, require `Authorization: Bearer <Firebase ID token>`, and are scoped to the
signed-in user (every query filters by `uid`).

`GET|POST /opportunities`, `PUT|DELETE /opportunities/:id` — same shape for `/learning`, `/plans`, `/goals`, `/reminders`.
`GET /me` upserts the user profile. `GET /health` is public.

## Code map

- `server/src/models` — Mongoose schemas (`User`, `Opportunity`, `Learning`, `FuturePlan`, `Goal`, `Reminder`)
- `server/src/controllers/crud.ts` — generic user-isolated CRUD controller factory
- `server/src/middleware/auth.ts` — Firebase token verification
- `client/src/context/DataContext.tsx` — optimistic data layer (instant checkbox feedback, rollback on error)
- `client/src/lib/utils.ts` — checklist → status/progress rules
- `client/src/lib/actions.ts` — "Action Needed" ranking
- `client/src/pages/*` — feature pages; `client/src/components/*` — shell, palette, quick-add, shared UI

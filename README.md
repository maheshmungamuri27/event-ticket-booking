# Stubby: Event Ticket Booking System

[![CI](https://github.com/maheshmungamuri27/event-ticket-booking/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maheshmungamuri27/event-ticket-booking/actions/workflows/ci.yml)

**Live demo:** [event-ticket-booking-gilt.vercel.app](https://event-ticket-booking-gilt.vercel.app)

A full-stack event ticket booking app built for the Incubyte TDD kata.

## Problem statement

Organizations need a reliable event-ticket workflow for public users and administrators. The system must prevent overselling, reject invalid or duplicate events, secure booking operations with authentication, preserve booking totals, and allow cancellations only under controlled conditions. Stubby addresses this as a complete REST + SPA solution with transactional SQLite booking operations and role-based administration.

## Creative and novel additions

Beyond the required feature set, Stubby includes a live **authenticated demand dashboard**. It combines confirmed bookings, cancellations, tickets sold, gross revenue, active events, and category demand in one protected view. This turns operational data into a useful product signal rather than limiting the admin experience to basic CRUD.

Additional creative touches include perforated ticket-card layouts, responsive filters, low-seat warnings, accessible dialogs, live countdown labels, server-error feedback, and an atomic booking/cancellation model that avoids overselling.

- **Backend:** Node.js 22, TypeScript, Express 5, SQLite (`better-sqlite3`), JWT auth, zod validation
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router
- **Tests:** Vitest (backend unit + HTTP integration with supertest; frontend with Testing Library)

Users register and log in, browse and search upcoming events, book a chosen number of tickets and cancel before the event starts. Admins create, edit and delete events and add seats.

## Screenshots

| 1. Login | 2. Login form (redacted) | 3. Registration |
| --- | --- | --- |
| ![Login](docs/screenshots/login.png) | ![Login form with fields redacted](docs/screenshots/login-prefilled-redacted.png) | ![Register](docs/screenshots/register.png) |

| 4. Events overview | 5. Workshop filter | 6. Event list continuation |
| --- | --- | --- |
| ![Events overview](docs/screenshots/events-overview.png) | ![Workshop filter](docs/screenshots/workshop-filter.png) | ![Event list continuation](docs/screenshots/events-list-continuation.png) |

| 7. Booking dialog | 8. My bookings | 9. Cancel booking confirmation |
| --- | --- | --- |
| ![Booking dialog](docs/screenshots/booking-dialog.png) | ![My bookings](docs/screenshots/my-bookings.png) | ![Cancel booking confirmation](docs/screenshots/cancel-booking-confirmation.png) |

| 10. Cancelled booking | 11. Analytics |
| --- | --- |
| ![Cancelled booking](docs/screenshots/cancelled-booking.png) | ![Analytics](docs/screenshots/analytics.png) |

The redacted login screenshot has its email and password fields cleared before publication.

## Quick start

Install [Node.js 22 or newer](https://nodejs.org), then from this folder:

```bash
npm run setup   # installs both apps and creates the demo admin and events (once)
npm start       # starts API on :4000 and web app on :5173
```

Open http://localhost:5173. Admin login: `admin@example.com` / `admin12345`. Or register a new account to book as a regular user. Run all tests with `npm test`.

## Deployment (Render + Vercel)

The API and frontend deploy separately. The repository includes a Render Blueprint in [`render.yaml`](render.yaml) and Vercel SPA routing in [`frontend/vercel.json`](frontend/vercel.json).

1. Push this repository to GitHub and import it in Render using **New → Blueprint**. Review the service before applying it. The API uses Render's Free instance with a local SQLite database.
2. In Render, set `CORS_ORIGIN` to the exact Vercel site origin (for example, `https://your-project.vercel.app`, with no trailing slash). Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to the credentials you want for the initial administrator.
3. Import the same GitHub repository in Vercel and set the project **Root Directory** to `frontend`. Add `VITE_API_BASE_URL` as an environment variable with the Render API origin (for example, `https://event-ticket-booking-api.onrender.com`, with no trailing slash), then deploy.
4. After Vercel assigns the production domain, confirm that Render's `CORS_ORIGIN` matches it exactly and redeploy the API if you changed the value.

On API startup, demo events are added only when the events catalogue is empty, so a fresh deployment has events to display without reseeding a populated database.

The Render Blueprint generates `JWT_SECRET` automatically. Render Free has an ephemeral filesystem and no persistent disk, so accounts, events, and bookings stored in SQLite can be lost when the service restarts, spins down, or redeploys. This is suitable only when that data-loss risk is acceptable. Do not use the demo admin password for a public deployment.

## Run it locally (step by step)

Requires Node 22+.

```bash
# 1. Backend (http://localhost:4000)
cd backend
npm install
cp .env.example .env        # optional; the values below are also the defaults for development
npm run seed                # creates admin@example.com / admin12345 and 8 demo events
npm run dev

# 2. Frontend (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev                 # proxies /api to localhost:4000
```

`npm run dev` reads environment variables from your shell, so export the ones you need (see `backend/.env.example`). Key settings: `JWT_SECRET` (required when `NODE_ENV=production`), `DATABASE_PATH`, `CORS_ORIGIN`, and `ADMIN_EMAIL`/`ADMIN_PASSWORD` to create an administrator at start-up.

Public registration always creates a regular user. Admins are provisioned only with `ADMIN_EMAIL`/`ADMIN_PASSWORD` or `npm run seed`.

### Tests

```bash
cd backend  && npm test            # or: npm run test:coverage
cd frontend && npm test
```

GitHub Actions runs typechecks, coverage tests and production builds for both packages on every pull request and push to `main` ([workflow](.github/workflows/ci.yml)). The latest local results are in [`docs/test-report.md`](docs/test-report.md): 161 backend tests and 37 frontend tests.

## API

All endpoints except `/api/health`, `/api/auth/register` and `/api/auth/login` need `Authorization: Bearer <token>`.

| Method and path | Access | Notes |
| --- | --- | --- |
| `POST /api/auth/register` | public | `{ name, email, password }` creates a regular user |
| `POST /api/auth/login` | public | returns `{ token, user }` |
| `GET /api/auth/me` | user | current user |
| `POST /api/events` | admin | create event; duplicate code is `409 EVENT_CODE_TAKEN` |
| `GET /api/events` | user | upcoming events, soonest first |
| `GET /api/events/search` | user | `q`, `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`, `includePast` |
| `GET /api/events/:id` | user | single event |
| `PUT /api/events/:id` | admin | partial update; seats cannot be changed here |
| `DELETE /api/events/:id` | admin | `409 EVENT_HAS_BOOKINGS` if confirmed bookings exist |
| `POST /api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| `POST /api/events/:id/book` | user | `{ "tickets": 2 }` |
| `GET /api/bookings/me` | user | own bookings with event details and `canCancel` |
| `POST /api/bookings/:id/cancel` | owner | only before the event starts, never twice |

Errors use one envelope: `{ "error": { "code", "message", "details?" } }`.

### Business rules and the choices I made

- **Event code:** unique, case-insensitive (stored upper-case), enforced on create and update.
- **Ticket count:** a whole number from 1 up to the seats available, otherwise `400` (`VALIDATION_ERROR` or `INSUFFICIENT_SEATS`) and seats do not change.
- **Past events:** booking an event that has started is `409 EVENT_STARTED`. The exact start time counts as started.
- **Booking record:** stores user, event, tickets, unit price at booking time, total, booking time and status. Totals are computed in integer cents.
- **Cancellation:** owner only (`403` otherwise), only before the start (`409`), never twice (`409`). Seats are returned.
- **Atomicity:** booking and cancelling run in one SQLite transaction, and seats are taken with a guarded `UPDATE ... WHERE seats_available >= n`, so seats cannot go negative.
- **Events with bookings:** deleting an event with confirmed bookings is refused; once all are cancelled it can be deleted.
- **Past events can be created** (for example to backfill), but they are hidden from the upcoming list.

## Architecture

```
backend/src
  auth/      users, JWT, auth routes
  events/    event service, repository, schemas, routes
  bookings/  booking service, repository, routes
  db/        schema, unit of work (transactions)
  http/      app, auth middleware, error handler
  container.ts   composition root (dependency wiring)
frontend/src
  api/ auth/ components/ pages/ lib/
```

Routes are thin, services hold the rules, repositories hold SQL. Dependencies point inward through small interfaces (`Clock`, `UnitOfWork`, `BookingActivity`), so time-dependent rules are tested with a fake clock.

## Development process

Backend work followed red, green, refactor, visible in `git log` as paired `test(...)` then `feat(...)` commits (and a `refactor(...)` commit). The frontend helpers and the two main components were done the same way. CI (`.github/workflows/ci.yml`) runs typecheck, tests with coverage and the build for both packages.

## My AI Usage

**Tools:** Claude (Claude Code, model Claude Sonnet 5.5) and GitHub Copilot.

**How it was used:**
- Chose the stack and architecture, and drafted the API shape and business-rule decisions listed above.
- Wrote the tests first, then the implementation, for the backend and for the frontend helpers and components. Every commit that involved the AI carries a `Co-Authored-By` trailer.
- Generated the React/Tailwind UI and the visual design (ticket-stub cards), then drove the running app with Playwright to check the flows and capture the screenshots. One real bug was found that way (category colours dropped by Tailwind v4) and fixed.
- Wrote this README and the CI workflow.

**What went wrong along the way:** one test fixture used one-character event codes that the schema correctly rejects, so the test was fixed rather than the rule. Frontend page components have little automated coverage (see the test report).

**Reflection:** AI accelerated scaffolding, test generation, debugging, and repetitive implementation, but the final implementation still required human review of business rules, API contracts, SQL behavior, security boundaries, UI states, and test failures. The most useful workflow was test first, then implementation, followed by focused validation and review. Next time, I would export every AI session earlier, add more page-level browser tests, and establish the deployment pipeline before the final feature pass.

The assessment's chat-history requirement is addressed in [`prompts/`](prompts/). Exported AI sessions must remain unedited and can be redacted only for credentials, personal information, or local file paths.

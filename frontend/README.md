# Drill Twin frontend

The web client for the Team Drill Twin to-do list application. It talks to the team's FastAPI and MySQL backend over its REST API.

## What it does

- Registration, login, logout and sessions that survive a refresh
- Lists: create, rename, delete, open counts and progress
- Tasks: create, edit, complete, reopen, delete, priorities, due dates, search, filters and sorting
- A dashboard, and an Upcoming page that groups open tasks by day
- Reminders and in-app notifications
- Separate layouts for desktop, and for tablets and phones

Built with React, TypeScript, Vite, Tailwind CSS, React Router, Axios, TanStack Query and Lucide icons.

## Run it locally

You need Node.js 22.12 or newer, and the backend running. The backend is currently on the `database` branch; its README covers the MySQL setup. It listens on port 8000 by default.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. No `.env` file is needed unless your backend runs somewhere else.

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 5173 |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build on port 4173 |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |

## Configuration

Copy `.env.example` to `.env` to change these.

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_BASE_URL` | API address used by the browser. Anything starting with `VITE_` is public, so never put a secret here. | empty (same origin) |
| `DEV_API_TARGET` | Where the development server forwards `/api` | `http://127.0.0.1:8000` |

Leave `APP_ORIGIN` unset in the backend's `.env` during local development. If it is set, it has to be `http://localhost:5173`, or every write is refused with "Origin not permitted".

## Structure

```text
src/
  components/   UI by feature, with shared pieces in common/ and layout/
  context/      Session, toasts, and the "new task" and "new list" dialogs
  hooks/        TanStack Query hooks, one file per resource
  pages/        One component per route
  routes/       Route table and access guards
  services/     Axios instance and API functions
  types/        API types
  utils/        Dates, filtering and validation
```

- The session lives in the backend's HttpOnly cookie. The app never reads or stores a token; it asks `GET /api/auth/me` who is signed in.
- Any 401 clears cached data and returns to the login page, then back to the same page after logging in.
- The API returns UTC times without an offset. `utils/dates.ts` is the only place that converts them.

## Deployment

The page and the API must share one origin. The session cookie is `SameSite=Strict`, the backend rejects writes from other origins, and it sends no CORS headers.

1. Build with `npm run build` and serve `dist/` over HTTPS.
2. Forward `/api/*` on that same address to the backend.
3. Serve `index.html` for every other path that isn't a file, so refreshing a page such as `/tasks` works.
4. On the backend, set `APP_ENV=production` and `APP_ORIGIN` to the public address, without a trailing slash.

## Known limitations

These come from the current API:

- A task can't move to another list, because `PATCH /api/tasks/{id}` doesn't accept `list_id`.
- Reminders become notifications only when something calls the backend's `/api/internal/process-reminders` endpoint on a schedule. There are no emails, sounds or push alerts.
- Deleting a reminder marks it as cancelled, so it stays in the history.
- There is no password reset, email verification or display name.

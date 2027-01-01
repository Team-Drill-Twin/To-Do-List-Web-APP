# To-Do List frontend

The web client for To-Do List, built by Team Drill Twin. It talks to the team's FastAPI and MySQL backend over its REST API.

## What it does

- Registration, login, logout and sessions that survive a refresh
- Lists: create, rename, delete, open counts and progress
- Tasks: create, edit, complete, reopen, delete, priorities, due dates, search, filters and sorting
- Drag-and-drop ordering inside a list, by mouse, touch or keyboard
- Light and dark themes that follow the device unless you pick one
- A dashboard, and an Upcoming page that groups open tasks by day
- Reminders and in-app notifications
- Separate layouts for desktop, and for tablets and phones

Built with React, TypeScript, Vite, Tailwind CSS, React Router, Axios, TanStack Query, dnd kit and Lucide icons.

## Run it locally

You need Node.js 22.12 or newer, and the backend running. The backend is in the repository root; its README covers the MySQL setup. It listens on port 8000 by default.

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
| `npm run typecheck` | Type-check only |
| `npm test` | Unit tests |

## Configuration

Copy `.env.example` to `.env` to change these.

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_BASE_URL` | API address used by the browser. Anything starting with `VITE_` is public, so never put a secret here. | empty (same origin) |
| `DEV_API_TARGET` | Where the development server forwards `/api` | `http://127.0.0.1:8000` |

The backend's session cookie is `SameSite=None`, which browsers only keep when it is also `Secure`. With `APP_ENV=development` it isn't, so logging in appears to work and the next request is refused. Until the backend changes that, set `APP_ENV=production` in its `.env` for local use too; browsers accept `Secure` cookies on `localhost`.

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
- The theme and each list's drag order are saved in `localStorage` through `utils/storage.ts`. Nothing about the session is.
- Colours are CSS variables in `index.css`, with the dark values in one block.
- The API returns UTC times without an offset. `utils/dates.ts` is the only place that converts them.

## Deployment

The normal Vercel setup keeps browser requests on the frontend's origin and forwards API requests through the server-side proxy:

1. Set the Vercel project's **Root Directory** to `frontend`.
2. Set the server-side `API_BASE_URL` environment variable to the HTTPS origin of the backend API. Do not include credentials, a path, query, or fragment.
3. Leave `VITE_API_BASE_URL` unset or empty. `vercel.json` rewrites `/api/*` requests to `/api/proxy`, which forwards the request and session cookies to the backend. Other application routes are rewritten to `index.html`.
4. Configure the backend's trusted origin for the frontend deployment. Use `APP_ORIGINS` for explicit origins (including Preview deployments); `APP_ORIGIN` is supported as a legacy single-origin fallback when `APP_ORIGINS` is unset. See the root README for the Preview configuration example.

`VITE_API_BASE_URL` is only needed for the optional direct-backend setup, where the browser calls the backend at a separate address. In that arrangement, the backend must allow the frontend origin, and browsers that block third-party cookies may refuse the session cookie. `VITE_` values are included in the public frontend bundle, so never put a password, secret key, or private credential in them.

## Known limitations

These come from the current API:

- A task can't move to another list, because `PATCH /api/tasks/{id}` doesn't accept `list_id`.
- The order you drag tasks into is saved in that browser only, because the API has no position field.
- Reminders become in-app notifications when the backend's scheduler runs, once a minute. There are no emails, sounds or push alerts.
- A cancelled reminder stays in the history; the API has no way to remove it.
- There is no password reset, email verification or display name.

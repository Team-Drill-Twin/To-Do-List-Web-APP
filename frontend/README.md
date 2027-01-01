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

The frontend can be deployed in two ways:

- **On its own address**, such as Vercel, with `VITE_API_BASE_URL` set to the backend's address. The backend has to list the frontend's address under `allow_origins` in `main.py`. Browsers that block third-party cookies will refuse the session cookie in this setup.
- **On the backend's address**, with `/api/*` reaching FastAPI and `VITE_API_BASE_URL` left empty.

For Vercel, set the project's **Root Directory** to `frontend`. The included `vercel.json` sets the build command to `npm run build`, the output directory to `dist`, and rewrites application routes to `index.html` so React Router paths work on refresh. It does not forward `/api` requests.

Set `VITE_API_BASE_URL` in the Vercel project's environment variables. Vite embeds `VITE_` variables in the public bundle, so it must never contain a password, secret key or private credential.

On the backend, set `APP_ENV=production` and `APP_ORIGIN` to the public frontend address, without a trailing slash. Writes from any other address are refused.

## Known limitations

These come from the current API:

- A task can't move to another list, because `PATCH /api/tasks/{id}` doesn't accept `list_id`.
- The order you drag tasks into is saved in that browser only, because the API has no position field.
- Reminders become in-app notifications when the backend's scheduler runs, once a minute. There are no emails, sounds or push alerts.
- A cancelled reminder stays in the history; the API has no way to remove it.
- There is no password reset, email verification or display name.

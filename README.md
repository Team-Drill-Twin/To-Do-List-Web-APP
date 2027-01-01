<div align="center">

<img src="assets/atf-todo-logo.png" width="64" height="64" alt="ATF To-Do List — make room for what matters">

# To-Do List

### Make room for what matters.

A responsive task manager for organising lists, tracking progress, and keeping your next steps in view.

[Open the production application](https://to-do-list-azure-six-59.vercel.app/) · [Contributors](CONTRIBUTORS.md) · [Quick start](#quick-start)

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?logo=fastapi&logoColor=white)
![MySQL](https://img.shields.io/badge/Database-MySQL%208-4479A1?logo=mysql&logoColor=white)
![React](https://img.shields.io/badge/UI-React-61DAFB?logo=react&logoColor=20232A)
![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite&logoColor=white)

</div>

> **Production URL:** [to-do-list-azure-six-59.vercel.app](https://to-do-list-azure-six-59.vercel.app/) is the canonical application link. Vercel Preview deployments are temporary review builds, not the production URL. Production functionality has not been independently verified.

## On this page

- [Project overview](#project-overview)
- [Features](#features)
- [Screenshots and demo](#screenshots-and-demo)
- [How it works](#how-it-works)
- [Technology stack](#technology-stack)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Testing](#testing)
- [Security](#security)
- [Known limitations and verification](#known-limitations-and-verification)
- [ATF project and contributors](#atf-project-and-contributors)

## Project overview

To-Do List is a full-stack to-do list web application by Team Drill Twin. It brings user accounts, task lists, completion tracking, and due-date planning together in a responsive interface. The React client talks to a FastAPI service, which stores accounts, sessions, lists, tasks, reminders, and notifications in MySQL.

The application includes a dashboard for reviewing progress and upcoming work, alongside dedicated list, task, reminder, and notification views.

## Features

- **Accounts and sessions:** Register, log in, log out, and resume a session with a server-managed cookie.
- **Personal lists:** Create, rename, and delete lists; list data is scoped to the signed-in user.
- **Task management:** Add, edit, and delete tasks; move tasks between open and completed states.
- **Task organisation:** Set priority and due dates; search, filter, and sort tasks.
- **Progress views:** See list completion progress, a dashboard, and upcoming dated tasks.
- **Reminders and notifications:** Schedule reminders for open tasks and view resulting in-app notifications.
- **Responsive interface:** Layouts adapt to desktop, tablet, and phone screens.

## Screenshots and demo

There are no genuine application screenshots or recorded walkthroughs in the repository yet. The small browser favicon is not an application screenshot, so it is not presented as one here.

### Walkthrough video

**Coming soon:** a genuine walkthrough will be added here when one is recorded. The planned ATF demonstration will be no longer than three minutes and will show account access, list and task management, completion states, and the dashboard. No video link is available yet.

## How it works

```mermaid
flowchart LR
    Visitor[Browser] --> Client[React + TypeScript]
    Client -->|JSON REST API and session cookie| API[FastAPI]
    API -->|User-scoped queries| DB[(MySQL)]
    API -->|Background reminder checks| Worker[Reminder worker]
    Worker -->|Creates due notifications| DB
    Client -->|Loads lists, tasks, reminders, notifications| API
```

The browser sends API requests with the session cookie. The API resolves the session to a user and scopes list, task, reminder, and notification access to that account. The reminder worker checks pending reminders from the API process and records due notifications in MySQL.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Data fetching and UI | TanStack Query, Axios, Lucide |
| Backend | Python, FastAPI, Uvicorn |
| Storage | MySQL 8+, `mysql-connector-python` |
| Authentication | HttpOnly session cookie, Argon2 password hashing |

## Quick start

### Prerequisites

- Python 3.10 or newer
- Node.js 22.12 or newer and npm
- MySQL Server 8 or newer

### 1. Prepare the database

Start MySQL, then execute [`database/schema.sql`](database/schema.sql) in MySQL Workbench or with a MySQL client. The schema creates the `atf_todo_db` database and its tables.

Create a dedicated MySQL account for the app with only the permissions it needs; avoid using the MySQL root account.

### 2. Configure and start the API

From the repository root, create a Python virtual environment and install the backend dependencies:

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Set the backend environment variables described in [Configuration](#configuration), then start the API:

```bash
uvicorn main:app --reload
```

The API listens at `http://127.0.0.1:8000` by default. Its interactive API documentation is available at `http://127.0.0.1:8000/docs`.

### 3. Start the frontend

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` requests to `http://127.0.0.1:8000` by default.

## Configuration

Provide settings through the local environment or an untracked local `.env` file. Never commit credentials or secrets.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `DB_USER` | API | MySQL account name; required. |
| `DB_PASSWORD` | API | MySQL account password; required. |
| `DB_HOST` | API | MySQL host; defaults to `127.0.0.1`. |
| `DB_PORT` | API | MySQL port; defaults to `3306`. |
| `DB_NAME` | API | Database name; defaults to `atf_todo_db`. |
| `APP_ENV` | API | Set to `production` to mark the session cookie secure. |
| `APP_ORIGINS` | API | Optional comma-separated explicit trusted frontend origins in addition to the production default. Use this to allow Preview deployments; wildcards are rejected. |
| `APP_ORIGIN` | API | Legacy single-origin fallback, used only when `APP_ORIGINS` is unset. |
| `DEV_API_TARGET` | Frontend dev server | Optional backend URL for the local `/api` proxy; defaults to `http://127.0.0.1:8000`. |
| `VITE_API_BASE_URL` | Frontend | Optional browser API base URL. `VITE_` values are public in the built client; never put secrets here. |
| `API_BASE_URL` | Vercel API proxy | HTTPS origin of the backend API used by the server-side proxy; do not include credentials. |

For Vercel deployments, the frontend project's root directory is `frontend`. Configure the server-side `API_BASE_URL` for the proxy and the backend's database and application settings in the relevant deployment environment. The production origin is trusted by default. On the Railway backend service, set `APP_ORIGINS` to the following exact value to allow the stable integration Preview:

```text
https://to-do-list-web-app-frontend-git-integration-to-do-list19.vercel.app
```

Do not include quotes or a trailing slash. The production URL above remains the canonical link; Preview URLs are temporary and can have separate environment settings.

## Testing

Run the frontend unit and proxy tests from `frontend/`:

```bash
npm test
```

Other frontend checks:

```bash
npm run lint
npm run build
```

Run the backend route smoke tests from the repository root:

```bash
python tests/run_without_mysql_driver.py
```

The smoke-test helper avoids connecting to MySQL. It does not replace end-to-end testing against a dedicated test database.

## Security

- Passwords are hashed with Argon2; session tokens are random and only their SHA-256 digests are stored in the database.
- The session cookie is `HttpOnly`, has a seven-day lifetime, and is marked `Secure` in production or over HTTPS.
- API queries for user-owned resources are scoped to the authenticated user.
- Browser write requests require JSON and an explicitly trusted `Origin`; requests without an origin are rejected unless they use Bearer authentication. CORS and write-origin checks use the same explicit allowlist.
- Use a dedicated database account, keep deployment secrets in environment settings, and do not commit credentials.

## Known limitations and verification

- Task edits do not currently support moving a task to a different list.
- Reminder notifications are in-app only; email, sound, and browser push notifications are not implemented.
- Reminder processing runs in the API process. Its execution in any particular hosting environment has not been independently verified.
- Password reset, email verification, and display-name management are not implemented.
- This README and the checked-in source describe intended behavior; they do not establish that the production deployment is currently functioning.
- No genuine app screenshots or video are checked in yet.

## ATF project and contributors

This repository contains Team Drill Twin's To-Do List project for the ATF AI Challenge. The contributors and their assigned responsibilities are listed in [`CONTRIBUTORS.md`](CONTRIBUTORS.md).

- [Justice Essel (@esseljustice616-create)](https://github.com/esseljustice616-create) — Integration, testing, deployment, and GitHub coordination.
- [Tamara (@Tamara2-hub)](https://github.com/Tamara2-hub) — Database, FastAPI, and backend development.
- [Luis (@haganluis-gif)](https://github.com/haganluis-gif) — Authentication.
- [Seth (@demi956)](https://github.com/demi956) — Frontend development.
- [Shaibu (@yakubshaib6)](https://github.com/yakubshaib6) — Lists and items development.

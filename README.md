<<<<<<< HEAD
# To-Do-List-Web-APP
A secure, responsive To-Do List web application that allows users to create accounts, manage multiple task lists, track progress and store their tasks online.
=======
# ATF To-Do — integrated FastAPI + MySQL app

This version **integrates the actual uploaded `index.html` frontend and original Python API routes** with the MySQL + FastAPI backend. It does not use SQLite or PostgreSQL.

## What is preserved

The frontend still calls `/api/signup`, `/api/login`, `/api/logout`, `/api/lists`, `/api/lists/{id}`, `/api/lists/{id}/items`, and `/api/items/{id}`. The login is stored in a 7-day HttpOnly `sid` cookie, so the existing `fetch()` calls work when frontend and API are on the **same origin**. The `GET /api/lists` response still nests `items` with `id`, `text`, and `done` fields. Additional endpoints under `/api/tasks`, `/api/reminders`, and `/api/notifications` provide advanced features. The supplied `index.html` has been minimally enhanced with a **Remind** button and an in-app **Notifications** page.

## Setup in MySQL Workbench

1. Ensure you have a running **MySQL Server 8+**; Workbench alone is only an SQL client.
2. Open `database/schema.sql` in Workbench and execute the entire SQL file. This creates `atf_todo_db` with `users`, `sessions`, `lists`, `tasks`, `reminders`, and `notifications`.
3. Create a MySQL account for the app (see commented example at end of schema). Give it SELECT/INSERT/UPDATE/DELETE permissions, not root permissions. Supply the matching credentials in `.env`.

## Start locally on Windows from this project folder

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env with your MySQL credentials.
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Open http://127.0.0.1:8000/login to register and then http://127.0.0.1:8000/ for lists. The API documentation is at http://127.0.0.1:8000/docs . Do not run the old `app.py`, which uses a different database architecture.

## Extra features

The **Remind** button schedules reminders with a timezone-aware timestamp. **Notifications** displays stored reminder notifications. **Reminder records do not fire automatically**: a trusted external scheduled job must POST to `/api/internal/process-reminders` with `x-cron-secret` matching the `CRON_SECRET` environment variable. Until configured, reminders remain pending and no notification appears. Sound alarms and browser push notifications are not implemented.

## Test

Install test dependency `pip install httpx` and run `python -m unittest discover -s tests`. The included tests cover routes and static files without requiring a running MySQL instance. Full database, login/logout and ownership integration tests require a **dedicated test MySQL database**; do not run the supplied original `test_app.py` because it tests the old SQLite server.

## Vercel

Deploy a **FastAPI Python project with `main.py` at the project root**. Keep frontend and API on the same origin (this project already serves `index.html` at `/` and `/login`). Use hosted MySQL 8+ with TLS/security access settings; Vercel cannot access your local MySQL `127.0.0.1`. Configure `DB_*`, `CRON_SECRET`, `APP_ENV=production`, and `APP_ORIGIN=https://<deployment>.vercel.app` in Vercel environment variables. The original Dockerfile is designed for another hosting approach and isn't needed for Vercel. For production hardening, add rate limiting, account verification, password reset, MySQL connection pooling/TLS, and comprehensive integration tests.

## API and security

- Every user resource query is scoped to the signed-in account. Cross-user IDs return 404.
- Passwords use Argon2; only SHA-256 hashes of randomly generated session tokens are stored.
- State-changing API endpoints (except protected scheduler) require JSON. Origin is checked for browser requests; cookies are `HttpOnly`, `SameSite=Strict`, and `Secure` on HTTPS/production.
- No passwords, database credentials, or scheduler secrets should be committed.
- Completing a task cancels its pending reminders; deleting lists cascades into tasks and reminders.

## Challenge demonstration account

Set `DEMO_EMAIL` and `DEMO_PASSWORD` in your private `.env` (a unique 12+ character demo password), then run `python seed_demo.py` once. It creates a list and both completed and incomplete tasks. Supply the credentials to the reviewers privately. Do not paste them in GitHub or the public README.
>>>>>>> 3b74af7 (ATF to-do list(warm up exercise))

## Contributors
This project was developed by a collaborative team. See [CONTRIBUTORS.md](CONTRIBUTORS.md) for contributor names, GitHub profiles, responsibilities, and branch contribution history.

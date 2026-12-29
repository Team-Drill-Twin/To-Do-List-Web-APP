"""Integrated FastAPI app: serves uploaded frontend and its original API contract."""
import os
from pathlib import Path
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from auth.routes import router as auth_router
from lists.routes import router as lists_router
from tasks.routes import router as tasks_router
from tasks.compat import router as items_router
from reminders.routes import router as reminders_router
from reminders.worker import router as scheduler_router, scheduler_lifespan
from notifications.routes import router as notifications_router
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="ATF To-Do List API",
    version="1.0.0",
    lifespan=scheduler_lifespan
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://to-do-list-azure-six-59.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
FRONTEND_DIR = Path(__file__).resolve().parent / "frontend" / "dist"
FRONTEND = FRONTEND_DIR / "index.html"

@app.middleware("http")
async def protect_cookie_writes(request: Request, call_next):
    # Cookie-authenticated, state-changing browser requests must be JSON from same origin.
    if request.url.path.startswith('/api/') and request.method in ('POST','PATCH','PUT','DELETE'):
        if request.url.path != '/api/internal/process-reminders':
            if request.headers.get('content-type','').split(';')[0].strip().lower() != 'application/json':
                return JSONResponse(status_code=415, content={'error':'JSON required'})
            origin = request.headers.get('origin')
            if origin:
                # Respect reverse proxies only through an explicitly configured public URL.
                app_origin = os.getenv('APP_ORIGIN', '').rstrip('/')
                expected = app_origin or str(request.base_url).rstrip('/')
                if origin.rstrip('/') != expected:
                    return JSONResponse(status_code=403, content={'error':'Origin not permitted'})
    return await call_next(request)

@app.exception_handler(HTTPException)
async def handle_http(request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code,content={'error':str(exc.detail)})

@app.exception_handler(RequestValidationError)
async def handle_validation(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400,content={'error':'Invalid or missing input','details':exc.errors()})

@app.get('/api/health')
def health():
    return {'status':'ok','message':'ATF To-Do API is running'}

# Serve React assets only when the frontend build exists.
ASSETS_DIR = FRONTEND_DIR / "assets"
FAVICON = FRONTEND_DIR / "favicon.svg"

if ASSETS_DIR.is_dir():
    app.mount(
        "/assets",
        StaticFiles(directory=ASSETS_DIR),
        name="frontend-assets"
    )

if FAVICON.is_file():
    @app.get("/favicon.svg")
    def favicon():
        return FileResponse(FAVICON)

if FRONTEND.is_file():
    @app.get("/")
    @app.get("/login")
    def homepage():
        return FileResponse(FRONTEND, media_type="text/html")

for r in (auth_router,lists_router,tasks_router,items_router,reminders_router,notifications_router,scheduler_router):
    app.include_router(r)

# React Router fallback: enabled only when a frontend build exists.
if FRONTEND.is_file():
    @app.get("/{full_path:path}")
    def frontend_fallback(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")

        requested_file = FRONTEND_DIR / full_path

        if requested_file.is_file():
            return FileResponse(requested_file)

        return FileResponse(FRONTEND, media_type="text/html")

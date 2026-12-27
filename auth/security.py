"""Session cookies for the existing To-Do frontend; optional bearer support for API clients."""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, Request
from pwdlib import PasswordHash
from database.connection import database

password_hash = PasswordHash.recommended()
SESSION_DAYS = 7
COOKIE_NAME = "sid"
DUMMY_PASSWORD_HASH = password_hash.hash("invalid-password-placeholder")

def digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()

def issue_token(conn, user_id: int) -> str:
    token = secrets.token_urlsafe(48)
    expiry = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=SESSION_DAYS)
    cur = conn.cursor()
    try:
        cur.execute("INSERT INTO sessions (user_id,token_hash,expires_at) VALUES (%s,%s,%s)",
                    (user_id, digest(token), expiry))
    finally:
        cur.close()
    return token

def request_token(request: Request) -> str:
    auth = request.headers.get("authorization", "")
    scheme, _, value = auth.partition(" ")
    if scheme.lower() == "bearer" and value.strip():
        return value.strip()
    return request.cookies.get(COOKIE_NAME, "")

def current_user(request: Request) -> int:
    token = request_token(request)
    if not token:
        raise HTTPException(401, "Please log in")
    with database() as conn:
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute("""SELECT s.user_id FROM sessions s JOIN users u ON u.user_id=s.user_id
                           WHERE s.token_hash=%s AND s.expires_at>UTC_TIMESTAMP()""", (digest(token),))
            record = cur.fetchone()
        finally:
            cur.close()
    if not record:
        raise HTTPException(401, "Please log in")
    return record["user_id"]

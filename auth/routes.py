"""Existing frontend routes (/api/signup, /api/login, /api/logout) plus /api/auth/* aliases."""
import re
import secrets
from os import getenv
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, field_validator
from mysql.connector import IntegrityError
from auth.security import (
    COOKIE_NAME,
    DUMMY_PASSWORD_HASH,
    SESSION_DAYS,
    current_user,
    digest,
    issue_token,
    password_hash,
    request_token,
)
from database.connection import database

router = APIRouter(tags=["Authentication"])

class Credentials(BaseModel):
    email: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value):
        value = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Enter a valid email address")
        return value

def cookie_secure(request: Request) -> bool:
    return getenv("APP_ENV", "development").lower() == "production" or request.url.scheme == "https"

def set_cookie(request: Request, response: Response, token: str):
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        secure=cookie_secure(request),
        samesite="strict",
        max_age=SESSION_DAYS * 86400,
        path="/",
    )

def clear_cookie(request: Request, response: Response):
    response.delete_cookie(COOKIE_NAME, path="/", samesite="strict", secure=cookie_secure(request), httponly=True)

@router.post("/api/signup")
@router.post("/api/auth/register")
def signup(data: Credentials, request: Request, response: Response):
    if len(data.password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters")
    hashed = password_hash.hash(data.password)
    # Email is the identifier in the uploaded frontend; no username is required.
    with database() as conn:
        cur = conn.cursor()
        try:
            try:
                cur.execute(
                    "INSERT INTO users (username,email,password_hash) VALUES (%s,%s,%s)",
                    ("user_" + secrets.token_hex(12), data.email, hashed),
                )
                user_id = cur.lastrowid
            except IntegrityError:
                raise HTTPException(409, "That account already exists. Log in instead.")
            token = issue_token(conn, user_id)
        finally:
            cur.close()
    set_cookie(request, response, token)
    return {"user_id": user_id}

@router.post("/api/login")
@router.post("/api/auth/login")
def login(data: Credentials, request: Request, response: Response):
    with database() as conn:
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute("SELECT user_id,password_hash FROM users WHERE email=%s", (data.email,))
            user = cur.fetchone()
            stored_hash = user["password_hash"] if user else DUMMY_PASSWORD_HASH
            try:
                valid = password_hash.verify(data.password, stored_hash)
            except Exception:
                valid = False
            if not user or not valid:
                raise HTTPException(401, "Wrong email/username or password")
            token = issue_token(conn, user["user_id"])
        finally:
            cur.close()
    set_cookie(request, response, token)
    return {"message": "Logged in"}

@router.post("/api/logout")
@router.post("/api/auth/logout")
def logout(request: Request, response: Response):
    token = request_token(request)
    if token:
        with database() as conn:
            cur = conn.cursor(dictionary=True)
            try:
                cur.execute(
                    "SELECT user_id FROM sessions WHERE token_hash=%s AND expires_at>UTC_TIMESTAMP()",
                    (digest(token),),
                )
                row = cur.fetchone()
                if row:
                    cur.execute(
                        "DELETE FROM sessions WHERE user_id=%s AND token_hash=%s",
                        (row["user_id"], digest(token)),
                    )
            finally:
                cur.close()
    clear_cookie(request, response)
    return {"message": "Logged out"}

@router.get("/api/auth/me")
def me(user_id: int = Depends(current_user)):
    with database() as conn:
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute("SELECT user_id, email, created_at FROM users WHERE user_id=%s", (user_id,))
            return cur.fetchone()
        finally:
            cur.close()

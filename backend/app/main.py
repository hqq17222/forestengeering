import hashlib
import os
import secrets
import sqlite3
import time
from functools import wraps
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "app.db")

ROLE_ADMIN = "admin"
ROLE_INSTRUCTOR = "instructor"
ROLE_MEMBER = "member"

app = FastAPI(title="Forest Engineering Local Preview API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterPayload(BaseModel):
    username: str
    email: str
    password: str


class LoginPayload(BaseModel):
    email: str
    password: str


class ContentPayload(BaseModel):
    module_key: str
    title: str
    body_text: str


class CommentPayload(BaseModel):
    content_item_id: int
    body: str


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120000)
    return f"{salt.hex()}:{digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split(":", 1)
    except ValueError:
        return False
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 120000
    )
    return secrets.compare_digest(digest.hex(), digest_hex)


def create_session(user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    expires_at = int(time.time()) + 60 * 60 * 24
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)",
            (token, user_id, expires_at),
        )
        conn.commit()
    return token


def require_roles(*roles: str):
    def decorator(func):
        @wraps(func)
        def wrapper(user=Depends(get_current_user), *args, **kwargs):
            if user["role"] not in roles:
                raise HTTPException(status_code=403, detail="Permission denied")
            return func(user=user, *args, **kwargs)

        return wrapper

    return decorator


def get_current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.replace("Bearer ", "", 1).strip()
    now_ts = int(time.time())

    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT u.id, u.username, u.email, u.role
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > ? AND u.is_active = 1
            """,
            (token, now_ts),
        ).fetchone()

    if not row:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    return dict(row)


def init_db() -> None:
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL CHECK (role IN ('admin', 'instructor', 'member')),
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                expires_at INTEGER NOT NULL,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS content_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                module_key TEXT NOT NULL,
                title TEXT NOT NULL,
                body_text TEXT NOT NULL,
                published INTEGER NOT NULL DEFAULT 1,
                updated_by INTEGER,
                updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
                FOREIGN KEY (updated_by) REFERENCES users(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                content_item_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                body TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'pending')),
                created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
                FOREIGN KEY (content_item_id) REFERENCES content_items(id),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )
        conn.commit()


def ensure_seed_data() -> None:
    with get_conn() as conn:
        def upsert_user(username: str, email: str, password: str, role: str):
            row = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
            if row:
                return
            conn.execute(
                "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)",
                (username, email, hash_password(password), role),
            )

        upsert_user("admin", "admin@local", "admin123", ROLE_ADMIN)
        upsert_user("instructor", "instructor@local", "instructor123", ROLE_INSTRUCTOR)
        upsert_user("member", "member@local", "member123", ROLE_MEMBER)

        content_count = conn.execute("SELECT COUNT(*) AS c FROM content_items").fetchone()["c"]
        if content_count == 0:
            conn.execute(
                """
                INSERT INTO content_items (module_key, title, body_text, published)
                VALUES (?, ?, ?, 1)
                """,
                (
                    "intro",
                    "森林工程专论课程导学",
                    "本页面用于本机预览：包含课程简介、角色权限与留言测试。",
                ),
            )
        conn.commit()


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    ensure_seed_data()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/register")
def register(payload: RegisterPayload):
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    with get_conn() as conn:
        exists = conn.execute(
            "SELECT id FROM users WHERE username = ? OR email = ?",
            (payload.username, payload.email),
        ).fetchone()
        if exists:
            raise HTTPException(status_code=409, detail="Username or email already exists")

        conn.execute(
            "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)",
            (payload.username, payload.email, hash_password(payload.password), ROLE_MEMBER),
        )
        conn.commit()

    return {"message": "registered"}


@app.post("/auth/login")
def login(payload: LoginPayload):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, username, email, password_hash, role FROM users WHERE email = ? AND is_active = 1",
            (payload.email,),
        ).fetchone()

    if not row or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_session(row["id"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": row["id"],
            "username": row["username"],
            "email": row["email"],
            "role": row["role"],
        },
    }


@app.get("/auth/me")
def me(user=Depends(get_current_user)):
    return {"user": user}


@app.get("/content")
def list_content():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, module_key, title, body_text, updated_at FROM content_items WHERE published = 1 ORDER BY id DESC"
        ).fetchall()
    return {"items": [dict(r) for r in rows]}


@app.post("/content")
def create_content(payload: ContentPayload, user=Depends(get_current_user)):
    if user["role"] not in (ROLE_ADMIN, ROLE_INSTRUCTOR):
        raise HTTPException(status_code=403, detail="Permission denied")

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO content_items (module_key, title, body_text, published, updated_by)
            VALUES (?, ?, ?, 1, ?)
            """,
            (payload.module_key, payload.title, payload.body_text, user["id"]),
        )
        conn.commit()

    return {"message": "content created"}


@app.post("/comments")
def create_comment(payload: CommentPayload, user=Depends(get_current_user)):
    if user["role"] not in (ROLE_ADMIN, ROLE_INSTRUCTOR, ROLE_MEMBER):
        raise HTTPException(status_code=403, detail="Permission denied")

    with get_conn() as conn:
        content_exists = conn.execute(
            "SELECT id FROM content_items WHERE id = ? AND published = 1",
            (payload.content_item_id,),
        ).fetchone()
        if not content_exists:
            raise HTTPException(status_code=404, detail="Content not found")

        conn.execute(
            "INSERT INTO comments (content_item_id, user_id, body, status) VALUES (?, ?, ?, 'visible')",
            (payload.content_item_id, user["id"], payload.body),
        )
        conn.commit()

    return {"message": "comment created"}


@app.get("/comments")
def list_comments(content_item_id: int):
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT c.id, c.body, c.created_at, u.username
            FROM comments c
            JOIN users u ON u.id = c.user_id
            WHERE c.content_item_id = ? AND c.status = 'visible'
            ORDER BY c.id DESC
            """,
            (content_item_id,),
        ).fetchall()

    return {"items": [dict(r) for r in rows]}

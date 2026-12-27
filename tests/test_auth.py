import unittest
from datetime import datetime, timedelta, timezone
from contextlib import contextmanager

from fastapi.testclient import TestClient
from mysql.connector import IntegrityError


class FakeCursor:
    def __init__(self, db, dictionary=False):
        self.db = db
        self.dictionary = dictionary
        self._rows = []
        self.rowcount = 0
        self.lastrowid = None

    def execute(self, sql, params=()):
        sql = " ".join(sql.strip().split())
        self.rowcount = 0
        self._rows = []
        if sql.startswith("INSERT INTO users"):
            username, email, pw = params
            if any(u["email"] == email for u in self.db["users"].values()) or any(u["username"] == username for u in self.db["users"].values()):
                raise IntegrityError("duplicate")
            uid = max(self.db["users"].keys(), default=0) + 1
            self.db["users"][uid] = {"user_id": uid, "username": username, "email": email, "password_hash": pw, "created_at": datetime.now(timezone.utc).replace(tzinfo=None)}
            self.lastrowid = uid
            self.rowcount = 1
        elif sql.startswith("SELECT user_id,password_hash FROM users WHERE email=%s"):
            email = params[0]
            row = next((u for u in self.db["users"].values() if u["email"] == email), None)
            self._rows = [{"user_id": row["user_id"], "password_hash": row["password_hash"]}] if row else []
        elif sql.startswith("INSERT INTO sessions"):
            user_id, token_hash, expires_at = params
            sid = max(self.db["sessions"].keys(), default=0) + 1
            self.db["sessions"][sid] = {"session_id": sid, "user_id": user_id, "token_hash": token_hash, "expires_at": expires_at}
            self.lastrowid = sid
            self.rowcount = 1
        elif "FROM sessions s JOIN users u" in sql and "s.token_hash=%s" in sql and "s.expires_at>UTC_TIMESTAMP()" in sql:
            token_hash = params[0]
            now = datetime.now(timezone.utc).replace(tzinfo=None)
            row = next((s for s in self.db["sessions"].values() if s["token_hash"] == token_hash and s["expires_at"] > now), None)
            self._rows = [{"user_id": row["user_id"]}] if row else []
        elif sql.startswith("SELECT user_id FROM sessions WHERE token_hash=%s AND expires_at>UTC_TIMESTAMP()"):
            token_hash = params[0]
            now = datetime.now(timezone.utc).replace(tzinfo=None)
            row = next((s for s in self.db["sessions"].values() if s["token_hash"] == token_hash and s["expires_at"] > now), None)
            self._rows = [{"user_id": row["user_id"]}] if row else []
        elif sql.startswith("DELETE FROM sessions WHERE user_id=%s AND token_hash=%s"):
            user_id, token_hash = params
            before = len(self.db["sessions"])
            self.db["sessions"] = {k: v for k, v in self.db["sessions"].items() if not (v["user_id"] == user_id and v["token_hash"] == token_hash)}
            self.rowcount = before - len(self.db["sessions"])
        elif sql.startswith("SELECT user_id, email, created_at FROM users WHERE user_id=%s"):
            uid = params[0]
            row = self.db["users"].get(uid)
            self._rows = [{"user_id": row["user_id"], "email": row["email"], "created_at": row["created_at"]}] if row else []
        elif sql.startswith("SELECT list_id,name FROM lists WHERE user_id=%s ORDER BY list_id"):
            uid = params[0]
            self._rows = [(l["list_id"], l["name"]) for l in sorted(self.db["lists"].values(), key=lambda x: x["list_id"]) if l["user_id"] == uid]
        elif "SELECT t.task_id,t.list_id,t.description,t.is_completed" in sql and "FROM tasks t JOIN lists l" in sql:
            uid = params[0]
            rows = []
            for t in sorted(self.db["tasks"].values(), key=lambda x: x["task_id"]):
                l = self.db["lists"].get(t["list_id"])
                if l and l["user_id"] == uid:
                    rows.append((t["task_id"], t["list_id"], t["description"], t["is_completed"]))
            self._rows = rows
        elif sql.startswith("INSERT INTO lists"):
            user_id, name = params
            lid = max(self.db["lists"].keys(), default=0) + 1
            self.db["lists"][lid] = {"list_id": lid, "user_id": user_id, "name": name}
            self.lastrowid = lid
            self.rowcount = 1
        elif sql.startswith("SELECT 1 FROM lists WHERE list_id=%s AND user_id=%s"):
            list_id, uid = params
            ok = any(l["list_id"] == list_id and l["user_id"] == uid for l in self.db["lists"].values())
            self._rows = [(1,)] if ok else []
        elif sql.startswith("INSERT INTO tasks"):
            if len(params) == 2:
                list_id, desc = params
                tid = max(self.db["tasks"].keys(), default=0) + 1
                self.db["tasks"][tid] = {"task_id": tid, "list_id": list_id, "description": desc, "is_completed": 0}
                self.lastrowid = tid
                self.rowcount = 1
            else:
                list_id, desc, priority, due_at = params
                tid = max(self.db["tasks"].keys(), default=0) + 1
                self.db["tasks"][tid] = {"task_id": tid, "list_id": list_id, "description": desc, "is_completed": 0, "priority": priority, "due_at": due_at}
                self.lastrowid = tid
                self.rowcount = 1
        elif sql.startswith("SELECT t.task_id FROM tasks t JOIN lists l") and "WHERE t.task_id=%s AND l.user_id=%s" in sql:
            task_id, uid = params
            t = self.db["tasks"].get(task_id)
            l = self.db["lists"].get(t["list_id"]) if t else None
            self._rows = [(task_id,)] if t and l and l["user_id"] == uid else []
        else:
            raise NotImplementedError(sql)

    def fetchone(self):
        return self._rows[0] if self._rows else None

    def fetchall(self):
        return list(self._rows)

    def close(self):
        pass


class FakeConn:
    def __init__(self, db):
        self.db = db
    def cursor(self, dictionary=False):
        return FakeCursor(self.db, dictionary=dictionary)
    def commit(self):
        pass
    def rollback(self):
        pass
    def close(self):
        pass


def make_fake_database(db):
    @contextmanager
    def _db():
        conn = FakeConn(db)
        try:
            yield conn
        finally:
            conn.close()
    return _db


class AuthTests(unittest.TestCase):
    def setUp(self):
        self.db = {"users": {}, "sessions": {}, "lists": {}, "tasks": {}}
        fake_db = make_fake_database(self.db)
        import auth.security as sec
        import auth.routes as ar
        import lists.routes as lr
        import tasks.compat as tc
        self._patches = []
        for mod in (sec, ar, lr, tc):
            self._patches.append((mod, mod.database))
            mod.database = fake_db
        from main import app
        self.client = TestClient(app)

    def tearDown(self):
        for mod, orig in self._patches:
            mod.database = orig

    def _signup(self, email="a@example.com", password="password123"):
        return self.client.post("/api/signup", json={"email": email, "password": password})

    def _login(self, email="a@example.com", password="password123"):
        return self.client.post("/api/login", json={"email": email, "password": password})

    def test_registration_success(self):
        r = self._signup()
        self.assertEqual(r.status_code, 200)
        self.assertIn("user_id", r.json())
        self.assertIn("sid", r.cookies)

    def test_duplicate_registration(self):
        self.assertEqual(self._signup().status_code, 200)
        r = self._signup()
        self.assertEqual(r.status_code, 409)

    def test_invalid_email(self):
        r = self._signup(email="not-an-email")
        self.assertEqual(r.status_code, 400)

    def test_weak_password(self):
        r = self._signup(password="short")
        self.assertEqual(r.status_code, 400)
        self.assertIn("8 characters", r.json()["error"])

    def test_login_success_and_me(self):
        self._signup()
        r = self._login()
        self.assertEqual(r.status_code, 200)
        me = self.client.get("/api/auth/me")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["email"], "a@example.com")
        self.assertIn("user_id", me.json())
        self.assertIn("created_at", me.json())

    def test_login_wrong_password(self):
        self._signup()
        r = self._login(password="wrongpass1")
        self.assertEqual(r.status_code, 401)

    def test_login_unknown_email(self):
        r = self._login(email="nobody@example.com", password="password123")
        self.assertEqual(r.status_code, 401)

    def test_session_restoration_by_cookie(self):
        self._signup()
        c2 = TestClient(self.client.app)
        c2.cookies.update(self.client.cookies)
        me = c2.get("/api/auth/me")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["email"], "a@example.com")

    def test_expired_session_rejected(self):
        self._signup()
        for s in self.db["sessions"].values():
            s["expires_at"] = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(seconds=1)
        me = self.client.get("/api/auth/me")
        self.assertEqual(me.status_code, 401)

    def test_logout_invalidates_session(self):
        self._signup()
        r = self.client.post("/api/logout", json={})
        self.assertEqual(r.status_code, 200)
        me = self.client.get("/api/auth/me")
        self.assertEqual(me.status_code, 401)

    def test_logout_then_reuse_old_cookie_fails(self):
        self._signup()
        old_sid = self.client.cookies.get("sid")
        self.client.post("/api/logout", json={})
        c2 = TestClient(self.client.app)
        c2.cookies.set("sid", old_sid)
        r = c2.get("/api/auth/me")
        self.assertEqual(r.status_code, 401)

    def test_unauthenticated_protected_access(self):
        r = self.client.get("/api/lists")
        self.assertEqual(r.status_code, 401)

    def test_user_ownership_isolation(self):
        self._signup("a@example.com", "password123")
        ra = self.client.post("/api/lists", json={"name": "A list"})
        self.assertEqual(ra.status_code, 200)
        list_id = ra.json()["id"]
        c2 = TestClient(self.client.app)
        r = c2.post("/api/signup", json={"email": "b@example.com", "password": "password123"})
        self.assertEqual(r.status_code, 200)
        lb = c2.get("/api/lists")
        self.assertEqual(lb.status_code, 200)
        self.assertEqual(lb.json(), [])
        add = c2.post(f"/api/lists/{list_id}/items", json={"text": "steal"})
        self.assertEqual(add.status_code, 404)

    def test_session_cookie_flags(self):
        r = self._signup("c@example.com", "password123")
        set_cookie = r.headers.get("set-cookie", "")
        self.assertIn("HttpOnly", set_cookie)
        self.assertIn("Path=/", set_cookie)
        self.assertIn("samesite=strict", set_cookie.lower())
        self.assertIn("Max-Age=", set_cookie)

    def test_logout_without_session_is_ok(self):
        r = self.client.post("/api/logout", json={})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["message"], "Logged out")


if __name__ == "__main__":
    unittest.main()

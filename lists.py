"""Lists and items only. It has NO login: your login code must supply the user's id (uid).
db is an open sqlite3 connection. Never take uid from anything the browser sends."""
import re
import sqlite3


def connect(path):
    """Open every connection with this: SQLite forgets foreign_keys on each new one."""
    db = sqlite3.connect(path)
    db.execute("PRAGMA foreign_keys=ON")
    return db


def init(db):
    db.execute("CREATE TABLE IF NOT EXISTS lists (id INTEGER PRIMARY KEY AUTOINCREMENT,"
               " user_id INTEGER NOT NULL, name TEXT NOT NULL)")
    db.execute("CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT,"
               " list_id INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,"
               " body TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)")


class _DB:
    def __init__(self, c):
        self.c = c

    def q(self, sql, *args):
        return self.c.execute(sql, args).fetchall()


class Fail(Exception):
    def __init__(self, code, msg):
        self.code, self.msg = code, msg


def text(data, key, label):
    v = data.get(key)
    v = v.replace("\x00", "").strip() if isinstance(v, str) else ""
    if not v:
        raise Fail(400, f"{label} is required")
    try:
        v.encode()
    except UnicodeEncodeError:
        raise Fail(400, f"{label} has invalid characters")
    if len(v) > 500:
        raise Fail(400, f"{label} is too long")
    return v


def handle(conn, uid, method, path, data):
    """Returns (result, None). Raises Fail(code, message). Commit after success."""
    db = _DB(conn)
    if method != "GET" and not isinstance(data, dict):
        raise Fail(400, "Bad request")
    if method == "GET" and path == "/api/lists":
        lists = [{"id": i, "name": n, "items": []}
                 for i, n in db.q("SELECT id,name FROM lists WHERE user_id=? ORDER BY id", uid)]
        by_id = {l["id"]: l for l in lists}
        for i, lid, body, done in db.q(
                "SELECT items.id,list_id,body,done FROM items JOIN lists ON lists.id=list_id"
                " WHERE user_id=? ORDER BY done,items.id", uid):
            by_id[lid]["items"].append({"id": i, "text": body, "done": bool(done)})
        return lists, None
    if method == "POST" and path == "/api/lists":
        db.q("INSERT INTO lists (user_id,name) VALUES (?,?)", uid, text(data, "name", "List name"))
        return {}, None

    m = re.fullmatch(r"/api/(lists|items)/(\d{1,9})(/items)?", path)
    if not m:
        raise Fail(404, "Not found")
    kind, oid, sub = m[1], int(m[2]), m[3]
    # Ownership check: someone else's id looks the same as a missing one
    owned = ("SELECT 1 FROM lists WHERE id=? AND user_id=?" if kind == "lists" else
             "SELECT 1 FROM items JOIN lists ON lists.id=list_id WHERE items.id=? AND user_id=?")
    if not db.q(owned, oid, uid):
        raise Fail(404, "Not found")
    if kind == "lists" and sub and method == "POST":
        db.q("INSERT INTO items (list_id,body) VALUES (?,?)", oid, text(data, "text", "Item text"))
    elif sub:
        raise Fail(404, "Not found")
    elif method == "DELETE":
        if kind == "lists":  # does not rely on the foreign_keys setting
            db.q("DELETE FROM items WHERE list_id=?", oid)
        db.q(f"DELETE FROM {kind} WHERE id=?", oid)
    elif method == "PATCH" and kind == "lists":
        db.q("UPDATE lists SET name=? WHERE id=?", text(data, "name", "List name"), oid)
    elif method == "PATCH" and isinstance(data.get("done"), bool):
        db.q("UPDATE items SET done=? WHERE id=?", int(data["done"]), oid)
    elif method == "PATCH":
        db.q("UPDATE items SET body=? WHERE id=?", text(data, "text", "Item text"), oid)
    else:
        raise Fail(404, "Not found")
    return {}, None

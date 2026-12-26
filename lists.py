"""Lists and items only. It has NO login: your login code must supply the user's id (uid).
conn is an open MySQL 8 connection. Never take uid from anything the browser sends."""
import re


def init(conn):
    """Creates the tables if missing. conn is a PyMySQL or mysql-connector connection."""
    db = _DB(conn)
    db.q("CREATE TABLE IF NOT EXISTS lists (id INT AUTO_INCREMENT PRIMARY KEY,"
         " user_id INT NOT NULL, name VARCHAR(500) NOT NULL)"
         " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4")
    db.q("CREATE TABLE IF NOT EXISTS items (id INT AUTO_INCREMENT PRIMARY KEY,"
         " list_id INT NOT NULL, body VARCHAR(500) NOT NULL, done TINYINT NOT NULL DEFAULT 0,"
         " FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE)"
         " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4")
    conn.commit()


class _DB:
    def __init__(self, c):
        self.c = c

    def q(self, sql, *args):
        cur = self.c.cursor()
        try:
            cur.execute(sql.replace("?", "%s"), args)
            return cur.fetchall() if cur.description else []
        finally:
            cur.close()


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
        if kind == "lists":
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

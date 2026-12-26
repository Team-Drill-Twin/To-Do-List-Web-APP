# Lists and items part

- `lists.py`: server logic. Open every connection with `connect(path)`, call `init(conn)` once, then `handle(conn, uid, method, path, data)` for `/api/lists` and `/api/items` requests, and commit.
- `lists.html`: the screen. It sends users to `/login` when the server answers 401.
- Your login and web server must check the session, supply `uid`, require JSON on changes, and turn `Fail(code, msg)` into `{"error": msg}`.
- Written for SQLite; PostgreSQL needs small changes to the SQL.
- Test: `python test_lists.py`

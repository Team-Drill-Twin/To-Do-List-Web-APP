# Lists and items part (MySQL 8)

- `lists.py`: call `init(conn)` once, then `handle(conn, uid, method, path, data)`, and commit after success.
- `uid` is the numeric id from the login code, never from the browser.
- Your web server must require JSON on changes and turn `Fail(code, msg)` into `{"error": msg}`.
- `lists.html` is the screen; it goes to `/login` on a 401.
- Test: `pip install pymysql`, set the variables named in `test_lists.py`, then `python test_lists.py`.
- **Not yet checked against the team's schema.** If `lists` or `items` tables already exist, `init` leaves them as they are.

"""A short-lived MySQL connection per API request. No connection during module import."""
import os
from contextlib import contextmanager
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

@contextmanager
def database():
    conn = mysql.connector.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.getenv("DB_NAME", "atf_todo_db"),
        connection_timeout=8,
        autocommit=False,
        time_zone="+00:00",
    )
    try:
        yield conn
        conn.commit()
    except BaseException:
        conn.rollback()
        raise
    finally:
        conn.close()

"""Manually seed the test account needed for the challenge submission.

Set DEMO_EMAIL and DEMO_PASSWORD in the environment. Run once with:
    python seed_demo.py
Never commit the demo password or use the account for sensitive data.
"""
import os
from dotenv import load_dotenv
from mysql.connector import IntegrityError
from database.connection import database
from auth.security import password_hash

load_dotenv()
email = os.getenv('DEMO_EMAIL','').strip().lower()
password = os.getenv('DEMO_PASSWORD','')
if not email or len(password) < 12:
    raise SystemExit('Set DEMO_EMAIL and a strong DEMO_PASSWORD of 12+ characters before seeding')
with database() as conn:
    cur = conn.cursor()
    try:
        cur.execute('SELECT user_id FROM users WHERE email=%s', (email,))
        row = cur.fetchone()
        if row:
            print('Demo user already exists; no changes made.')
        else:
            import secrets
            cur.execute('INSERT INTO users(username,email,password_hash) VALUES(%s,%s,%s)',
                        ('demo_' + secrets.token_hex(10), email, password_hash.hash(password)))
            user_id = cur.lastrowid
            cur.execute('INSERT INTO lists(user_id,name) VALUES(%s,%s)', (user_id,'Demo list'))
            list_id = cur.lastrowid
            for desc,done in [('Open the app',True),('Add an item',False),('Tick it off',False)]:
                cur.execute('INSERT INTO tasks(list_id,description,is_completed) VALUES(%s,%s,%s)',
                            (list_id,desc,done))
            print('Created demo user and one list with completed/incomplete items.')
    finally:
        cur.close()

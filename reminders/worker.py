"""Trigger from trusted external scheduler via POST /api/internal/process-reminders.

Processes up to 100 due reminders per call, using a MySQL 8 row lock so
concurrent scheduler calls cannot send the same reminder twice.
Creates IN-APP notifications. This does not push to a closed browser.
"""
import os
import secrets
import hashlib
import logging
from fastapi import APIRouter, Header, HTTPException
from database.connection import database

router=APIRouter(tags=['Internal'])

@router.post('/api/internal/process-reminders')
def process_reminders(x_cron_secret:str|None=Header(default=None)):
    secret=os.getenv('CRON_SECRET','')
    if not secret or not x_cron_secret or not secrets.compare_digest(secret,x_cron_secret):
        received = x_cron_secret or ""
        logging.warning(
            "CRON AUTH CHECK: expected_len=%s expected_fp=%s received_len=%s received_fp=%s",
            len(secret),
            hashlib.sha256(secret.encode()).hexdigest()[:12] if secret else "EMPTY",
            len(received),
            hashlib.sha256(received.encode()).hexdigest()[:12] if received else "EMPTY",
        )
        raise HTTPException(401,'Unauthorized scheduler')
    processed=0
    cancelled=0
    with database() as conn:
        cur=conn.cursor(dictionary=True)
        try:
            cur.execute("""SELECT r.reminder_id,r.task_id,t.description,t.is_completed,l.user_id
                           FROM reminders r
                           JOIN tasks t ON t.task_id=r.task_id
                           JOIN lists l ON l.list_id=t.list_id
                           WHERE r.status='pending' AND r.remind_at <= UTC_TIMESTAMP()
                           ORDER BY r.remind_at LIMIT 100 FOR UPDATE SKIP LOCKED""")
            due=cur.fetchall()
            for row in due:
                if row['is_completed']:
                    cur.execute("UPDATE reminders SET status='cancelled' WHERE reminder_id=%s",(row['reminder_id'],))
                    cancelled+=1
                    continue
                cur.execute("""INSERT INTO notifications (user_id,reminder_id,message)
                               VALUES (%s,%s,%s)""",
                            (row['user_id'],row['reminder_id'],f"Reminder: {row['description']}"))
                cur.execute("UPDATE reminders SET status='sent' WHERE reminder_id=%s",(row['reminder_id'],))
                processed+=1
        finally:cur.close()
    return {'notifications_created':processed,'reminders_cancelled':cancelled,
            'note':'Run repeatedly if more than 100 reminders are due'}

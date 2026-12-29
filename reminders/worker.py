"""Reminder processing and in-process background scheduler."""

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter
from database.connection import database

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Internal"])


def process_reminders():
    """Create notifications for due reminders."""
    processed = 0
    cancelled = 0

    with database() as conn:
        cur = conn.cursor(dictionary=True)
        try:
            cur.execute("""
                SELECT r.reminder_id, r.task_id, t.description,
                       t.is_completed, l.user_id
                FROM reminders r
                JOIN tasks t ON t.task_id = r.task_id
                JOIN lists l ON l.list_id = t.list_id
                WHERE r.status = 'pending'
                  AND r.remind_at <= UTC_TIMESTAMP()
                ORDER BY r.remind_at
                LIMIT 100
                FOR UPDATE SKIP LOCKED
            """)

            due = cur.fetchall()

            for row in due:
                if row["is_completed"]:
                    cur.execute(
                        "UPDATE reminders SET status='cancelled' WHERE reminder_id=%s",
                        (row["reminder_id"],)
                    )
                    cancelled += 1
                    continue

                cur.execute("""
                    INSERT INTO notifications (user_id, reminder_id, message)
                    VALUES (%s, %s, %s)
                """, (
                    row["user_id"],
                    row["reminder_id"],
                    f"Reminder: {row['description']}"
                ))

                cur.execute(
                    "UPDATE reminders SET status='sent' WHERE reminder_id=%s",
                    (row["reminder_id"],)
                )
                processed += 1

        finally:
            cur.close()

    return {
        "notifications_created": processed,
        "reminders_cancelled": cancelled
    }


async def reminder_scheduler():
    """Check for due reminders every 60 seconds."""
    while True:
        try:
            result = await asyncio.to_thread(process_reminders)
            if result["notifications_created"] or result["reminders_cancelled"]:
                logger.info("Reminder processing: %s", result)

        except Exception:
            logger.exception("Background reminder processing failed")

        await asyncio.sleep(60)


@asynccontextmanager
async def scheduler_lifespan(app):
    """Start and stop the background reminder worker."""
    task = asyncio.create_task(reminder_scheduler())
    logger.info("Background reminder scheduler started.")

    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass
        logger.info("Background reminder scheduler stopped.")

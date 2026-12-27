from datetime import datetime
from fastapi import APIRouter,Depends,HTTPException
from pydantic import BaseModel,field_validator
from auth.security import current_user
from database.connection import database
from tasks.routes import utc_naive

router=APIRouter(prefix='/api/reminders',tags=['Reminders'])

class ReminderCreate(BaseModel):
    task_id:int
    remind_at:datetime
    @field_validator('remind_at')
    @classmethod
    def timezone_required(cls,v):
        if v.tzinfo is None or v.utcoffset() is None:
            raise ValueError('Reminder time must include timezone')
        return v

@router.get('')
def get_reminders(user_id:int=Depends(current_user)):
    with database() as conn:
        cur=conn.cursor(dictionary=True)
        try:
            cur.execute("""SELECT r.reminder_id,r.task_id,r.remind_at,r.status FROM reminders r
                           JOIN tasks t ON t.task_id=r.task_id
                           JOIN lists l ON l.list_id=t.list_id
                           WHERE l.user_id=%s ORDER BY r.remind_at""",(user_id,))
            return cur.fetchall()
        finally:cur.close()

@router.post('',status_code=201)
def create_reminder(body:ReminderCreate,user_id:int=Depends(current_user)):
    with database() as conn:
        cur=conn.cursor()
        try:
            cur.execute("""SELECT t.task_id FROM tasks t JOIN lists l ON l.list_id=t.list_id
                           WHERE t.task_id=%s AND l.user_id=%s AND t.is_completed=0""",
                        (body.task_id,user_id))
            if not cur.fetchone():raise HTTPException(404,'Open task not found')
            cur.execute('INSERT INTO reminders(task_id,remind_at) VALUES (%s,%s)',
                        (body.task_id,utc_naive(body.remind_at)))
            return {'reminder_id':cur.lastrowid,'message':'Reminder scheduled'}
        finally:cur.close()

@router.delete('/{reminder_id}')
def cancel_reminder(reminder_id:int,user_id:int=Depends(current_user)):
    with database() as conn:
        cur=conn.cursor()
        try:
            cur.execute("""UPDATE reminders r JOIN tasks t ON t.task_id=r.task_id
                           JOIN lists l ON l.list_id=t.list_id SET r.status='cancelled'
                           WHERE r.reminder_id=%s AND l.user_id=%s AND r.status='pending' """,
                        (reminder_id,user_id))
            if cur.rowcount==0:raise HTTPException(404,'Pending reminder not found')
            return {'message':'Reminder cancelled'}
        finally:cur.close()

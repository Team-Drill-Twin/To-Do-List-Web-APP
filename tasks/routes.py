from datetime import datetime, timezone
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from auth.security import current_user
from database.connection import database

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])

def utc_naive(dt):
    return dt.astimezone(timezone.utc).replace(tzinfo=None) if dt is not None else None

class TaskCreate(BaseModel):
    list_id: int = Field(gt=0)
    description: str = Field(min_length=1,max_length=500)
    priority: Literal['low','medium','high']='medium'
    due_at: datetime | None = None
    @field_validator('description')
    @classmethod
    def trimmed(cls,v):
        if not v.strip(): raise ValueError('Description cannot be blank')
        return v.strip()
    @field_validator('due_at')
    @classmethod
    def needs_timezone(cls,v):
        if v is not None and (v.tzinfo is None or v.utcoffset() is None):
            raise ValueError('Provide a timezone offset, e.g. 2027-01-01T15:00:00+00:00')
        return v

class TaskPatch(BaseModel):
    description: str | None = Field(default=None,min_length=1,max_length=500)
    is_completed: bool | None = None
    priority: Literal['low','medium','high'] | None = None
    due_at: datetime | None = None
    @field_validator('description')
    @classmethod
    def trimmed(cls,v):
        if v is not None and not v.strip(): raise ValueError('Description cannot be blank')
        return v.strip() if v is not None else None
    @field_validator('due_at')
    @classmethod
    def needs_timezone(cls,v):
        if v is not None and (v.tzinfo is None or v.utcoffset() is None):
            raise ValueError('Provide a timezone offset')
        return v

@router.get('')
def list_tasks(list_id: int | None = None,user_id: int = Depends(current_user)):
    with database() as conn:
        cur=conn.cursor(dictionary=True)
        try:
            query="""SELECT t.task_id,t.list_id,t.description,t.is_completed,t.priority,t.due_at,
                       t.created_at,t.updated_at FROM tasks t
                       JOIN lists l ON l.list_id=t.list_id
                       WHERE l.user_id=%s"""
            args=[user_id]
            if list_id is not None:
                query+=' AND t.list_id=%s'; args.append(list_id)
            cur.execute(query+' ORDER BY t.created_at DESC',tuple(args))
            return cur.fetchall()
        finally:cur.close()

@router.post('',status_code=201)
def create_task(body:TaskCreate,user_id:int=Depends(current_user)):
    with database() as conn:
        cur=conn.cursor()
        try:
            cur.execute('SELECT list_id FROM lists WHERE list_id=%s AND user_id=%s',(body.list_id,user_id))
            if not cur.fetchone(): raise HTTPException(404,'List not found')
            cur.execute("""INSERT INTO tasks (list_id,description,priority,due_at)
                           VALUES (%s,%s,%s,%s)""",
                        (body.list_id,body.description,body.priority,utc_naive(body.due_at)))
            return {'task_id':cur.lastrowid,'message':'Task created'}
        finally:cur.close()

@router.patch('/{task_id}')
def edit_task(task_id:int,body:TaskPatch,user_id:int=Depends(current_user)):
    updates=body.model_dump(exclude_unset=True)
    if not updates: raise HTTPException(400,'Supply at least one field')
    if any(v is None for k,v in updates.items() if k!='due_at'):
        raise HTTPException(422,'Only due_at can be set to null')
    if 'due_at' in updates:updates['due_at']=utc_naive(updates['due_at'])
    cols=', '.join(f'{k}=%s' for k in updates)
    with database() as conn:
        cur=conn.cursor()
        try:
            cur.execute(f"""UPDATE tasks t INNER JOIN lists l ON l.list_id=t.list_id
                        SET {cols} WHERE t.task_id=%s AND l.user_id=%s""",
                        tuple(updates.values())+(task_id,user_id))
            # For idempotent updates, rowcount can be zero even if the task exists.
            cur.execute("""SELECT t.task_id FROM tasks t JOIN lists l ON t.list_id=l.list_id
                           WHERE t.task_id=%s AND l.user_id=%s""",(task_id,user_id))
            if not cur.fetchone():raise HTTPException(404,'Task not found')
            if updates.get('is_completed') is True:
                cur.execute("UPDATE reminders SET status='cancelled' WHERE task_id=%s AND status='pending'",(task_id,))
            return {'task_id':task_id,'message':'Task updated'}
        finally:cur.close()

@router.delete('/{task_id}')
def delete_task(task_id:int,user_id:int=Depends(current_user)):
    with database() as conn:
        cur=conn.cursor()
        try:
            cur.execute("""DELETE t FROM tasks t JOIN lists l ON l.list_id=t.list_id
                           WHERE t.task_id=%s AND l.user_id=%s""",(task_id,user_id))
            if cur.rowcount==0:raise HTTPException(404,'Task not found')
            return {'message':'Task deleted'}
        finally:cur.close()

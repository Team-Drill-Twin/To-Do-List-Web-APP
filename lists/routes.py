"""List endpoints, with the nested items structure expected by index.html."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from auth.security import current_user
from database.connection import database

router = APIRouter(prefix="/api/lists", tags=["Lists"])

class ListBody(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    @field_validator("name")
    @classmethod
    def tidy(cls, value):
        if not value.strip():
            raise ValueError("List name is required")
        return value.strip()

@router.get("")
def get_lists(user_id: int = Depends(current_user)):
    with database() as conn:
        cur = conn.cursor()
        try:
            cur.execute("SELECT list_id,name FROM lists WHERE user_id=%s ORDER BY list_id", (user_id,))
            lists = [{"id": lid, "name": name, "items": []} for lid, name in cur.fetchall()]
            by_id = {record["id"]: record for record in lists}
            cur.execute("""SELECT t.task_id,t.list_id,t.description,t.is_completed
                           FROM tasks t JOIN lists l ON l.list_id=t.list_id
                           WHERE l.user_id=%s ORDER BY t.is_completed,t.task_id""", (user_id,))
            for task_id, list_id, text, completed in cur.fetchall():
                by_id[list_id]["items"].append({"id": task_id, "text": text, "done": bool(completed)})
            return lists
        finally:
            cur.close()

@router.post("")
def create_list(body: ListBody, user_id: int = Depends(current_user)):
    with database() as conn:
        cur = conn.cursor()
        try:
            cur.execute("INSERT INTO lists (user_id,name) VALUES (%s,%s)", (user_id,body.name))
            return {"id":cur.lastrowid,"name":body.name}
        finally: cur.close()

@router.patch("/{list_id}")
def rename_list(list_id: int, body: ListBody, user_id: int = Depends(current_user)):
    with database() as conn:
        cur = conn.cursor()
        try:
            cur.execute("UPDATE lists SET name=%s WHERE list_id=%s AND user_id=%s",
                        (body.name,list_id,user_id))
            if cur.rowcount == 0: raise HTTPException(404,"Not found")
            return {"id":list_id,"name":body.name}
        finally: cur.close()

@router.delete("/{list_id}")
def delete_list(list_id: int, user_id: int = Depends(current_user)):
    with database() as conn:
        cur = conn.cursor()
        try:
            cur.execute("DELETE FROM lists WHERE list_id=%s AND user_id=%s", (list_id,user_id))
            if cur.rowcount == 0: raise HTTPException(404,"Not found")
            return {"message":"List deleted"}
        finally: cur.close()

"""Compatibility API for the uploaded vanilla-JavaScript index.html."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from auth.security import current_user
from database.connection import database

router = APIRouter(tags=["Legacy-compatible Items"])

class NewItem(BaseModel):
    text: str = Field(min_length=1, max_length=500)

class EditItem(BaseModel):
    text: str | None = Field(default=None, max_length=500)
    done: bool | None = None
    @model_validator(mode="after")
    def validate_edit(self):
        if (self.text is None) == (self.done is None):
            raise ValueError("Provide exactly one of text or done")
        if self.text is not None and not self.text.strip():
            raise ValueError("Item text is required")
        return self

@router.post("/api/lists/{list_id}/items")
def add_item(list_id: int, body: NewItem, user_id: int = Depends(current_user)):
    if not body.text.strip(): raise HTTPException(400, "Item text is required")
    with database() as conn:
        cur = conn.cursor()
        try:
            cur.execute("SELECT 1 FROM lists WHERE list_id=%s AND user_id=%s", (list_id,user_id))
            if not cur.fetchone():raise HTTPException(404,"Not found")
            cur.execute("INSERT INTO tasks(list_id,description) VALUES (%s,%s)", (list_id,body.text.strip()))
            return {"id":cur.lastrowid}
        finally: cur.close()

@router.patch("/api/items/{item_id}")
def edit_item(item_id: int, body: EditItem, user_id: int = Depends(current_user)):
    with database() as conn:
        cur = conn.cursor()
        try:
            cur.execute("""SELECT t.task_id FROM tasks t JOIN lists l ON l.list_id=t.list_id
                           WHERE t.task_id=%s AND l.user_id=%s""", (item_id,user_id))
            if not cur.fetchone(): raise HTTPException(404,"Not found")
            if body.done is not None:
                cur.execute("UPDATE tasks SET is_completed=%s WHERE task_id=%s", (body.done,item_id))
                if body.done:
                    cur.execute("UPDATE reminders SET status='cancelled' WHERE task_id=%s AND status='pending'", (item_id,))
            else:
                cur.execute("UPDATE tasks SET description=%s WHERE task_id=%s", (body.text.strip(),item_id))
            return {"id":item_id}
        finally: cur.close()

@router.delete("/api/items/{item_id}")
def delete_item(item_id: int, user_id: int = Depends(current_user)):
    with database() as conn:
        cur = conn.cursor()
        try:
            cur.execute("""DELETE t FROM tasks t JOIN lists l ON l.list_id=t.list_id
                           WHERE t.task_id=%s AND l.user_id=%s""", (item_id,user_id))
            if cur.rowcount == 0: raise HTTPException(404,"Not found")
            return {"message":"Item deleted"}
        finally:cur.close()

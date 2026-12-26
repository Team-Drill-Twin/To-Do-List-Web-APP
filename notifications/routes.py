from fastapi import APIRouter,Depends,HTTPException
from auth.security import current_user
from database.connection import database

router=APIRouter(prefix='/api/notifications',tags=['Notifications'])

@router.get('')
def get_notifications(user_id:int=Depends(current_user)):
    with database() as conn:
        cur=conn.cursor(dictionary=True)
        try:
            cur.execute("""SELECT notification_id,reminder_id,message,is_read,created_at
                           FROM notifications WHERE user_id=%s ORDER BY created_at DESC""",(user_id,))
            return cur.fetchall()
        finally:cur.close()

@router.patch('/{notification_id}/read')
def mark_read(notification_id:int,user_id:int=Depends(current_user)):
    with database() as conn:
        cur=conn.cursor()
        try:
            cur.execute("""UPDATE notifications SET is_read=1
                           WHERE notification_id=%s AND user_id=%s""",(notification_id,user_id))
            cur.execute("""SELECT notification_id FROM notifications
                           WHERE notification_id=%s AND user_id=%s""",(notification_id,user_id))
            if not cur.fetchone():raise HTTPException(404,'Notification not found')
            return {'message':'Notification marked as read'}
        finally:cur.close()

export interface User {
  user_id: number
  email: string
  created_at: string
}

export interface Credentials {
  email: string
  password: string
}

export interface ListItem {
  id: number
  text: string
  done: boolean
}

export interface TaskList {
  id: number
  name: string
  items: ListItem[]
}

export type Priority = 'low' | 'medium' | 'high'

export interface Task {
  task_id: number
  list_id: number
  description: string
  is_completed: boolean
  priority: Priority
  due_at: string | null
  created_at: string
  updated_at: string
}

export interface NewTask {
  list_id: number
  description: string
  priority: Priority
  due_at: string | null
}

export type TaskChanges = Partial<Pick<Task, 'description' | 'is_completed' | 'priority' | 'due_at'>>

export type ReminderStatus = 'pending' | 'sent' | 'cancelled'

export interface Reminder {
  reminder_id: number
  task_id: number
  remind_at: string
  status: ReminderStatus
}

export interface NewReminder {
  task_id: number
  remind_at: string
}

export interface Notification {
  notification_id: number
  reminder_id: number | null
  message: string
  is_read: boolean
  created_at: string
}

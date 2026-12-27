import type { NewTask, Task, TaskChanges } from '../types'
import { api } from './api'

export async function fetchTasks(listId?: number) {
  const { data } = await api.get<Task[]>('/api/tasks', { params: { list_id: listId } })
  // MySQL booleans arrive as 0 and 1.
  return data.map((task) => ({ ...task, is_completed: Boolean(task.is_completed) }))
}

export async function createTask(task: NewTask) {
  const { data } = await api.post<{ task_id: number }>('/api/tasks', task)
  return data.task_id
}

export async function updateTask(id: number, changes: TaskChanges) {
  await api.patch(`/api/tasks/${id}`, changes)
}

export async function deleteTask(id: number) {
  await api.delete(`/api/tasks/${id}`)
}

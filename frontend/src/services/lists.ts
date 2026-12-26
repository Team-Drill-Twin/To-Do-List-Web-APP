import type { TaskList } from '../types'
import { api } from './api'

export async function fetchLists() {
  const { data } = await api.get<TaskList[]>('/api/lists')
  return data
}

export async function createList(name: string) {
  const { data } = await api.post<{ id: number; name: string }>('/api/lists', { name })
  return data
}

export async function renameList(id: number, name: string) {
  await api.patch(`/api/lists/${id}`, { name })
}

export async function deleteList(id: number) {
  await api.delete(`/api/lists/${id}`)
}

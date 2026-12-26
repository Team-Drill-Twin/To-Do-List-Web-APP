import type { NewReminder, Reminder } from '../types'
import { api } from './api'

export async function fetchReminders() {
  const { data } = await api.get<Reminder[]>('/api/reminders')
  return data
}

export async function createReminder(reminder: NewReminder) {
  await api.post('/api/reminders', reminder)
}

/** The backend keeps the record and marks it cancelled. Only pending ones qualify. */
export async function cancelReminder(id: number) {
  await api.delete(`/api/reminders/${id}`)
}

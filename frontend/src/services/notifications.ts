import type { Notification } from '../types'
import { api } from './api'

export async function fetchNotifications() {
  const { data } = await api.get<Notification[]>('/api/notifications')
  return data.map((item) => ({ ...item, is_read: Boolean(item.is_read) }))
}

export async function markNotificationRead(id: number) {
  await api.patch(`/api/notifications/${id}/read`)
}

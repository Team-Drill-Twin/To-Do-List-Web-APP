import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { readPreference, writePreference } from '../utils/storage'

function parse(value: string | null): number[] {
  try {
    const ids: unknown = JSON.parse(value ?? '[]')
    return Array.isArray(ids) ? ids.filter((id) => Number.isInteger(id)) : []
  } catch {
    return []
  }
}

/**
 * The order a user dragged a list's tasks into. The API has no field for it, so
 * it is kept in this browser and doesn't follow the user to other devices.
 */
export function useTaskOrder(listId?: number) {
  const { user } = useAuth()
  const key = `order:${user?.user_id}:${listId}`
  const [order, setOrder] = useState(() => parse(readPreference(key)))

  function saveOrder(next: number[]) {
    setOrder(next)
    writePreference(key, JSON.stringify(next))
  }
  return [order, saveOrder] as const
}

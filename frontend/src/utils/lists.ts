import type { TaskList } from '../types'

export function listProgress(list: TaskList) {
  const total = list.items.length
  const done = list.items.filter((item) => item.done).length
  return { total, done, open: total - done, percent: total ? Math.round((done / total) * 100) : 0 }
}

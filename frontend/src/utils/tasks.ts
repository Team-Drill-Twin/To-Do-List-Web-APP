import type { Priority, Task } from '../types'
import { dayOffset, parseUtc } from './dates'

export type StatusFilter = 'all' | 'open' | 'overdue' | 'done'
export type SortKey = 'newest' | 'oldest' | 'due' | 'priority' | 'name'

export interface TaskFilters {
  search: string
  status: StatusFilter
  priority: Priority | 'any'
  sort: SortKey
}

export const PRIORITIES: Priority[] = ['low', 'medium', 'high']
export const PRIORITY_LABEL: Record<Priority, string> = { low: 'Low', medium: 'Medium', high: 'High' }

export function isOverdue(task: Task, now: Date): boolean {
  return !task.is_completed && task.due_at !== null && parseUtc(task.due_at) < now
}

const time = (value: string) => parseUtc(value).getTime()

function compareDue(a: Task, b: Task): number {
  if (a.due_at === b.due_at) return 0
  if (a.due_at === null) return 1
  if (b.due_at === null) return -1
  return time(a.due_at) - time(b.due_at)
}

const COMPARE: Record<SortKey, (a: Task, b: Task) => number> = {
  newest: (a, b) => time(b.created_at) - time(a.created_at) || b.task_id - a.task_id,
  oldest: (a, b) => time(a.created_at) - time(b.created_at) || a.task_id - b.task_id,
  due: compareDue,
  priority: (a, b) =>
    PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority) || compareDue(a, b),
  name: (a, b) => a.description.localeCompare(b.description),
}

/** Applies the filters and sort, keeping completed tasks below open ones. */
export function filterTasks(tasks: Task[], filters: TaskFilters, now: Date): Task[] {
  const search = filters.search.trim().toLocaleLowerCase()
  return tasks
    .filter((task) => {
      if (search && !task.description.toLocaleLowerCase().includes(search)) return false
      if (filters.priority !== 'any' && task.priority !== filters.priority) return false
      if (filters.status === 'open') return !task.is_completed
      if (filters.status === 'done') return task.is_completed
      if (filters.status === 'overdue') return isOverdue(task, now)
      return true
    })
    .sort((a, b) => Number(a.is_completed) - Number(b.is_completed) || COMPARE[filters.sort](a, b))
}

export interface TaskStats {
  total: number
  open: number
  done: number
  overdue: number
  dueToday: number
  percent: number
}

export function taskStats(tasks: Task[], now: Date): TaskStats {
  const done = tasks.filter((task) => task.is_completed).length
  return {
    total: tasks.length,
    open: tasks.length - done,
    done,
    overdue: tasks.filter((task) => isOverdue(task, now)).length,
    dueToday: tasks.filter(
      (task) => !task.is_completed && task.due_at && dayOffset(parseUtc(task.due_at), now) === 0,
    ).length,
    percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
  }
}

/** Open tasks that have a due date, soonest first. */
export function scheduledTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => !task.is_completed && task.due_at).sort(compareDue)
}

import { CalendarClock } from 'lucide-react'
import type { Task } from '../../types'
import { dayOffset, formatDateTime, parseUtc } from '../../utils/dates'
import { isOverdue } from '../../utils/tasks'

export function DueLabel({ task, now }: { task: Task; now: Date }) {
  if (!task.due_at) return null
  const due = parseUtc(task.due_at)
  const overdue = isOverdue(task, now)
  const today = !task.is_completed && dayOffset(due, now) === 0
  return (
    <time
      dateTime={due.toISOString()}
      title={due.toLocaleString()}
      className={`inline-flex items-center gap-1.5 text-sm ${
        overdue ? 'font-semibold text-high' : today ? 'font-semibold text-blue-strong' : 'text-muted'
      }`}
    >
      <CalendarClock className="size-4 shrink-0" aria-hidden />
      <span>
        {overdue && 'Overdue: '}
        {formatDateTime(due, now)}
      </span>
    </time>
  )
}

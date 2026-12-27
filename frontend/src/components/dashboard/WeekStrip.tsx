import { Link } from 'react-router'
import type { Priority, Task } from '../../types'
import { addDays, dayOffset, parseUtc } from '../../utils/dates'
import { scheduledTasks } from '../../utils/tasks'

const PIP: Record<Priority, string> = { low: 'bg-low', medium: 'bg-[#e0902a]', high: 'bg-high' }
const MAX_PIPS = 6

/** The next seven days, with one mark per open task due that day. */
export function WeekStrip({ tasks, now }: { tasks: Task[]; now: Date }) {
  const scheduled = scheduledTasks(tasks)
  const days = Array.from({ length: 7 }, (_, offset) => ({
    offset,
    date: addDays(now, offset),
    due: scheduled.filter((task) => dayOffset(parseUtc(task.due_at!), now) === offset),
  }))

  return (
    <section aria-label="Next seven days" className="-mx-4 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
      <ol className="grid min-w-[34rem] grid-cols-7 gap-2">
        {days.map(({ offset, date, due }) => {
          const weekday = date.toLocaleDateString(undefined, { weekday: 'short' })
          return (
            <li key={offset}>
              <Link
                to={due.length ? `/upcoming#day-${offset}` : '/upcoming'}
                aria-label={`${date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}: ${due.length} due`}
                className={`flex h-full min-h-28 flex-col rounded-xl border p-3 transition-colors ${
                  offset === 0
                    ? 'border-blue bg-blue-soft'
                    : 'border-line bg-panel hover:border-field'
                }`}
              >
                <span className="text-sm text-muted">{offset === 0 ? 'Today' : weekday}</span>
                <span className="font-display text-3xl leading-tight font-semibold tabular-nums">
                  {date.getDate()}
                </span>
                <span className="mt-auto flex flex-wrap items-center gap-1">
                  {due.slice(0, MAX_PIPS).map((task) => (
                    <span
                      key={task.task_id}
                      className={`h-1.5 w-3.5 rounded-full ${PIP[task.priority]}`}
                    />
                  ))}
                  {due.length > MAX_PIPS && (
                    <span className="text-xs text-muted">+{due.length - MAX_PIPS}</span>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

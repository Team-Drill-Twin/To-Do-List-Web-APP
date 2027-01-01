import { Link } from 'react-router'
import type { Task, User } from '../../types'
import { dayOffset, parseUtc } from '../../utils/dates'
import { taskStats, type TaskStats } from '../../utils/tasks'

function greeting(now: Date): string {
  const hour = now.getHours()
  if (hour < 5) return 'Up late'
  if (hour < 12) return 'Good morning'
  return hour < 18 ? 'Good afternoon' : 'Good evening'
}

function summary({ total, open, overdue, dueToday }: TaskStats): string {
  if (total === 0) return 'Nothing on your plate yet. Add a task to get going.'
  if (open === 0) return 'Every task is completed. Enjoy it, or line up the next one.'
  if (overdue > 0) {
    return `${overdue} ${overdue === 1 ? 'task is' : 'tasks are'} overdue. Start there.`
  }
  if (dueToday > 0) return `${dueToday} ${dueToday === 1 ? 'task is' : 'tasks are'} due today.`
  return `Nothing is due today. ${open} open ${open === 1 ? 'task' : 'tasks'} to pick from.`
}

function Ring({ radius, percent, className }: { radius: number; percent: number; className: string }) {
  const length = 2 * Math.PI * radius
  return (
    <>
      <circle r={radius} className="stroke-navy-line" />
      {percent > 0 && (
        <circle
          r={radius}
          className={`transition-[stroke-dashoffset] duration-700 ease-out ${className}`}
          strokeDasharray={length}
          strokeDashoffset={length * (1 - percent / 100)}
          strokeLinecap="round"
          transform="rotate(-90)"
        />
      )}
    </>
  )
}

/** Outer ring: everything. Inner ring: only what is due today. */
function ProgressRings({ overall, today }: { overall: number; today: number }) {
  return (
    <svg
      viewBox="-50 -50 100 100"
      className="size-36 shrink-0 sm:size-44"
      fill="none"
      strokeWidth="8"
      role="img"
      aria-label={`${overall}% of all tasks completed, ${today}% of today’s tasks completed`}
    >
      <Ring radius={44} percent={overall} className="stroke-blue" />
      <Ring radius={32} percent={today} className="stroke-cyan" />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-white font-display text-[22px] font-semibold"
      >
        {overall}%
      </text>
    </svg>
  )
}

export function OverviewPanel({ user, tasks, now }: { user: User; tasks: Task[]; now: Date }) {
  const stats = taskStats(tasks, now)
  const today = taskStats(
    tasks.filter((task) => task.due_at && dayOffset(parseUtc(task.due_at), now) === 0),
    now,
  )
  const name = user.email.split('@')[0]
  const figures = [
    { label: 'Total', value: stats.total, to: '/tasks' },
    { label: 'Open', value: stats.open, to: '/tasks?status=open' },
    { label: 'Completed', value: stats.done, to: '/tasks?status=done' },
    { label: 'Overdue', value: stats.overdue, to: '/tasks?status=overdue' },
  ]

  return (
    <section className="on-navy rounded-2xl bg-linear-to-br from-navy to-navy-raised p-5 text-white sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-navy-text">
            {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none font-semibold wrap-anywhere sm:text-6xl">
            {greeting(now)}, {name}
          </h1>
          <p className="mt-3 text-navy-text sm:text-lg">{summary(stats)}</p>
        </div>
        <div className="flex items-center gap-5">
          <ProgressRings overall={stats.percent} today={today.percent} />
          <dl className="space-y-3 text-sm">
            <div className="border-l-4 border-blue pl-3">
              <dt className="text-navy-text">All tasks</dt>
              <dd className="font-semibold tabular-nums">
                {stats.done} of {stats.total} completed
              </dd>
            </div>
            <div className="border-l-4 border-cyan pl-3">
              <dt className="text-navy-text">Due today</dt>
              <dd className="font-semibold tabular-nums">
                {today.total ? `${today.done} of ${today.total} completed` : 'Nothing due'}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {figures.map(({ label, value, to }) => (
          <li key={label}>
            <Link
              to={to}
              className="flex items-baseline justify-between gap-2 rounded-xl bg-white/8 px-4 py-2.5 transition-colors hover:bg-white/15"
            >
              <span className="text-sm text-navy-text">{label}</span>
              <span
                className={`font-display text-3xl font-semibold tabular-nums ${
                  label === 'Overdue' && value > 0 ? 'text-navy-alert' : ''
                }`}
              >
                {value}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

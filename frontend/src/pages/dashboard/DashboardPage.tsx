import { CalendarCheck, ListChecks, Plus, Rows3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/common/Button'
import { Panel } from '../../components/common/Panel'
import { ProgressBar } from '../../components/common/ProgressBar'
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States'
import { OverviewPanel } from '../../components/dashboard/OverviewPanel'
import { PriorityBreakdown } from '../../components/dashboard/PriorityBreakdown'
import { WeekStrip } from '../../components/dashboard/WeekStrip'
import { QuickAdd } from '../../components/tasks/QuickAdd'
import { TaskList } from '../../components/tasks/TaskList'
import { useAuth } from '../../context/AuthContext'
import { useComposer } from '../../context/ComposerContext'
import { useLists } from '../../hooks/useLists'
import { useNow } from '../../hooks/useNow'
import { useTasks } from '../../hooks/useTasks'
import { listProgress } from '../../utils/lists'
import { filterTasks, scheduledTasks } from '../../utils/tasks'

interface SectionProps {
  title: string
  link?: { to: string; label: string }
  children: ReactNode
}

function Section({ title, link, children }: SectionProps) {
  return (
    <Panel>
      <header className="flex min-h-14 items-center justify-between gap-4 border-b border-line px-5">
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        {link && (
          <Link
            to={link.to}
            className="text-sm font-semibold text-blue-strong underline-offset-4 hover:underline"
          >
            {link.label}
          </Link>
        )}
      </header>
      {children}
    </Panel>
  )
}

function ListOverview() {
  const { data: lists, error, isPending, refetch } = useLists()
  const { newList } = useComposer()

  if (isPending) return <div className="p-4"><Skeleton rows={3} className="h-10" /></div>
  if (!lists) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (lists.length === 0) {
    return (
      <EmptyState icon={Rows3} title="No lists yet" message="Make one to start adding tasks.">
        <Button icon={Plus} onClick={newList}>
          Create a list
        </Button>
      </EmptyState>
    )
  }
  return (
    <ul className="p-3">
      {lists.slice(0, 6).map((list) => {
        const { open, percent } = listProgress(list)
        return (
          <li key={list.id}>
            <Link to={`/lists/${list.id}`} className="block rounded-lg px-2 py-2.5 hover:bg-canvas">
              <span className="mb-2 flex justify-between gap-3 text-sm">
                <span className="truncate font-medium">{list.name}</span>
                <span className="shrink-0 text-muted tabular-nums">{open} open</span>
              </span>
              <ProgressBar percent={percent} label={`${list.name} progress`} />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function DashboardPage() {
  const now = useNow()
  const { user } = useAuth()
  const { data: tasks, error, isPending, refetch } = useTasks()

  if (isPending || !user) return <Skeleton rows={3} className="h-48" />
  if (!tasks) {
    return (
      <Panel>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Panel>
    )
  }

  const deadlines = scheduledTasks(tasks).slice(0, 5)
  const recent = filterTasks(
    tasks,
    { search: '', status: 'open', priority: 'any', sort: 'newest' },
    now,
  ).slice(0, 5)

  return (
    <div className="space-y-5">
      <OverviewPanel user={user} tasks={tasks} now={now} />
      <QuickAdd />
      <WeekStrip tasks={tasks} now={now} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Section title="Next deadlines" link={{ to: '/upcoming', label: 'See upcoming' }}>
            {deadlines.length > 0 ? (
              <TaskList tasks={deadlines} now={now} />
            ) : (
              <EmptyState
                icon={CalendarCheck}
                title="No deadlines"
                message="Tasks with a due date line up here, soonest first."
              />
            )}
          </Section>
          <Section title="Recently added" link={{ to: '/tasks', label: 'See all tasks' }}>
            {recent.length > 0 ? (
              <TaskList tasks={recent} now={now} />
            ) : (
              <EmptyState
                icon={ListChecks}
                title="No open tasks"
                message="New tasks appear here as you add them."
              />
            )}
          </Section>
        </div>
        <div className="min-w-0 space-y-5">
          <Section title="Lists" link={{ to: '/lists', label: 'See all lists' }}>
            <ListOverview />
          </Section>
          <Section title="Open by priority">
            <PriorityBreakdown tasks={tasks} />
          </Section>
        </div>
      </div>
    </div>
  )
}

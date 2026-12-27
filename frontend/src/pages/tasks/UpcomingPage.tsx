import { CalendarCheck, Plus } from 'lucide-react'
import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { Button } from '../../components/common/Button'
import { PageHeader, Panel } from '../../components/common/Panel'
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States'
import { TaskList } from '../../components/tasks/TaskList'
import { useComposer } from '../../context/ComposerContext'
import { useNow } from '../../hooks/useNow'
import { useTasks } from '../../hooks/useTasks'
import type { Task } from '../../types'
import { dayOffset, formatDay, parseUtc } from '../../utils/dates'
import { isOverdue, scheduledTasks } from '../../utils/tasks'

interface Group {
  id: string
  title: string
  date?: string
  tasks: Task[]
}

function groupByDay(tasks: Task[], now: Date): Group[] {
  const groups = new Map<string, Group>()
  for (const task of scheduledTasks(tasks)) {
    const due = parseUtc(task.due_at!)
    const offset = dayOffset(due, now)
    const id = isOverdue(task, now) ? 'overdue' : `day-${offset}`
    const group = groups.get(id) ?? {
      id,
      title: id === 'overdue' ? 'Overdue' : formatDay(due, now),
      date:
        id !== 'overdue' && offset < 7
          ? due.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
          : undefined,
      tasks: [],
    }
    group.tasks.push(task)
    groups.set(id, group)
  }
  return [...groups.values()]
}

export function UpcomingPage() {
  const now = useNow()
  const { hash } = useLocation()
  const { newTask } = useComposer()
  const { data: tasks, error, isPending, refetch } = useTasks()
  const ready = tasks !== undefined

  // The dashboard's week strip links to a particular day.
  useEffect(() => {
    if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [ready, hash])

  const groups = groupByDay(tasks ?? [], now)
  const undated = tasks?.filter((task) => !task.is_completed && !task.due_at).length ?? 0

  return (
    <>
      <PageHeader
        title="Upcoming"
        description={
          undated > 0
            ? `Open tasks by due date. ${undated} more ${undated === 1 ? 'has' : 'have'} no date.`
            : 'Open tasks by due date.'
        }
      >
        <Button icon={Plus} onClick={() => newTask()} className="max-lg:hidden">
          New task
        </Button>
      </PageHeader>

      {isPending ? (
        <Skeleton rows={5} />
      ) : !tasks ? (
        <Panel>
          <ErrorState error={error} onRetry={() => void refetch()} />
        </Panel>
      ) : groups.length === 0 ? (
        <Panel>
          <EmptyState
            icon={CalendarCheck}
            title="Nothing scheduled"
            message="Give a task a due date and it will show up here on its day."
          />
        </Panel>
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.id} id={group.id} className="scroll-mt-20 lg:scroll-mt-6">
              <h2
                className={`mb-2 flex items-baseline gap-2.5 font-display text-2xl font-semibold ${
                  group.id === 'overdue' ? 'text-high' : ''
                }`}
              >
                {group.title}
                {group.date && group.date !== group.title && (
                  <span className="font-sans text-sm font-normal text-muted">{group.date}</span>
                )}
              </h2>
              <Panel>
                <TaskList tasks={group.tasks} now={now} />
              </Panel>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

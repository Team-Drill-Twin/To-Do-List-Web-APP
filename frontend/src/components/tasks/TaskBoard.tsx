import { ListChecks, Search, SearchX } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useNow } from '../../hooks/useNow'
import { useTaskOrder } from '../../hooks/useTaskOrder'
import { useTasks } from '../../hooks/useTasks'
import {
  filterTasks,
  moveTask,
  PRIORITIES,
  PRIORITY_LABEL,
  taskStats,
  type SortKey,
  type StatusFilter,
  type TaskFilters,
} from '../../utils/tasks'
import { Button } from '../common/Button'
import { inputClass } from '../common/Field'
import { Panel } from '../common/Panel'
import { EmptyState, ErrorState, Skeleton } from '../common/States'
import { QuickAdd } from './QuickAdd'
import { TaskList } from './TaskList'

const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'done', label: 'Completed' },
]

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'due', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'name', label: 'Name' },
]

// Dragging only makes sense within one list, so only list pages offer it.
const LIST_SORTS: typeof SORTS = [{ value: 'manual', label: 'My order' }, ...SORTS]

const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

/** Filters live in the address bar so they survive a refresh and the back button. */
function useTaskFilters(sorts: typeof SORTS) {
  const defaultSort = sorts[0].value
  const [params, setParams] = useSearchParams()
  const filters: TaskFilters = {
    search: params.get('q') ?? '',
    status: pick(params.get('status'), STATUSES.map((s) => s.value), 'all'),
    priority: pick(params.get('priority'), [...PRIORITIES, 'any'], 'any'),
    sort: pick(params.get('sort'), sorts.map((s) => s.value), defaultSort),
  }
  function setFilter(key: 'q' | 'status' | 'priority' | 'sort', value: string, fallback: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value === fallback) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  }
  return { filters, defaultSort, setFilter, clear: () => setParams({}, { replace: true }) }
}

export function TaskBoard({ listId }: { listId?: number }) {
  const now = useNow()
  const { data: tasks, error, isPending, refetch } = useTasks(listId)
  const sorts = listId === undefined ? SORTS : LIST_SORTS
  const { filters, defaultSort, setFilter, clear } = useTaskFilters(sorts)
  const [order, saveOrder] = useTaskOrder(listId)

  if (isPending) return <Skeleton rows={6} />
  if (!tasks) {
    return (
      <Panel>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Panel>
    )
  }

  const visible = filterTasks(tasks, filters, now, order)
  const stats = taskStats(tasks, now)
  const counts: Record<StatusFilter, number> = {
    all: stats.total,
    open: stats.open,
    overdue: stats.overdue,
    done: stats.done,
  }

  return (
    <div className="space-y-4">
      <QuickAdd listId={listId} />
      <Panel>
        <div className="space-y-3 border-b border-line p-3 sm:p-4">
          <div role="group" aria-label="Show" className="-mx-1 flex overflow-x-auto px-1 py-0.5 [scrollbar-width:none]">
            {STATUSES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filters.status === value}
                onClick={() => setFilter('status', value, 'all')}
                className="min-h-10 shrink-0 rounded-lg px-2.5 text-sm font-medium text-muted hover:text-ink sm:px-3 aria-pressed:bg-blue aria-pressed:text-white"
              >
                {label} <span className="tabular-nums opacity-75">{counts[value]}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_auto]">
            <label className="relative col-span-2 sm:col-span-1">
              <span className="sr-only">Search tasks</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <input
                type="search"
                placeholder="Search tasks"
                value={filters.search}
                onChange={(event) => setFilter('q', event.target.value, '')}
                className={`${inputClass} pl-9`}
              />
            </label>
            <select
              aria-label="Priority"
              value={filters.priority}
              onChange={(event) => setFilter('priority', event.target.value, 'any')}
              className={inputClass}
            >
              <option value="any">Any priority</option>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABEL[priority]} priority
                </option>
              ))}
            </select>
            <select
              aria-label="Sort by"
              value={filters.sort}
              onChange={(event) => setFilter('sort', event.target.value, defaultSort)}
              className={inputClass}
            >
              {sorts.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visible.length > 0 ? (
          <TaskList
            tasks={visible}
            now={now}
            showList={listId === undefined}
            onMove={
              filters.sort === 'manual'
                ? (taskId, overId) => saveOrder(moveTask(tasks, order, taskId, overId))
                : undefined
            }
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No tasks yet"
            message="Add the first one above. Priority and due date can wait until you need them."
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="No tasks match"
            message="Nothing fits the search and filters you’ve set."
          >
            <Button variant="secondary" onClick={clear}>
              Clear filters
            </Button>
          </EmptyState>
        )}
      </Panel>
    </div>
  )
}

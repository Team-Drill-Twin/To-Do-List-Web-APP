import { AlarmClockPlus, Pencil, Trash2 } from 'lucide-react'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { Link } from 'react-router'
import { useToggleTask } from '../../hooks/useTasks'
import type { Task } from '../../types'
import { IconButton } from '../common/Button'
import { DueLabel } from './DueLabel'
import { PriorityMark } from './PriorityMark'

export type TaskAction = 'edit' | 'remind' | 'delete'

interface TaskRowProps {
  task: Task
  now: Date
  /** Omitted where the list is already obvious from the page. */
  listName?: string
  onAction: (action: TaskAction, task: Task) => void
  /** Fills the space before the checkbox in lists that can be reordered. */
  dragHandle?: ReactNode
  dragging?: boolean
  ref?: Ref<HTMLLIElement>
  style?: CSSProperties
}

export function TaskRow({
  task,
  now,
  listName,
  onAction,
  dragHandle,
  dragging = false,
  ref,
  style,
}: TaskRowProps) {
  const toggle = useToggleTask()
  const done = task.is_completed

  return (
    <li
      ref={ref}
      style={style}
      className={`flex items-start gap-1 border-b border-line py-2 pr-2 pl-1 last:border-0 sm:items-center sm:pr-3 sm:pl-2 ${
        dragging ? 'relative z-10 rounded-xl bg-panel shadow-float' : 'hover:bg-canvas/60'
      }`}
    >
      {dragHandle}
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Completed: ${task.description}`}
        disabled={toggle.isPending}
        onClick={() => toggle.mutate(task)}
        className="group/check grid size-11 shrink-0 place-items-center rounded-lg"
      >
        <span
          className={`grid size-[22px] place-items-center rounded-full border-2 transition-colors ${
            done
              ? 'border-done bg-done text-panel'
              : 'border-field text-transparent group-hover/check:border-done group-hover/check:text-done'
          }`}
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden>
            <path
              d="M3 8.5l3.2 3.2L13 4.8"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="24"
              className={done ? 'animate-check' : ''}
            />
          </svg>
        </span>
      </button>

      <div className="min-w-0 flex-1 py-2">
        <p
          className={`leading-snug wrap-anywhere transition-colors ${
            done ? 'text-muted line-through' : 'font-medium'
          }`}
        >
          {task.description}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <PriorityMark priority={task.priority} />
          <DueLabel task={task} now={now} />
          {listName && (
            <Link
              to={`/lists/${task.list_id}`}
              className="max-w-48 truncate text-sm text-muted underline-offset-4 hover:text-link hover:underline"
            >
              {listName}
            </Link>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col sm:flex-row">
        {!done && (
          <IconButton
            icon={AlarmClockPlus}
            label={`New reminder for ${task.description}`}
            title="New reminder"
            className="hidden sm:grid"
            onClick={() => onAction('remind', task)}
          />
        )}
        <IconButton
          icon={Pencil}
          label={`Edit ${task.description}`}
          title="Edit task"
          onClick={() => onAction('edit', task)}
        />
        <IconButton
          icon={Trash2}
          label={`Delete ${task.description}`}
          title="Delete task"
          danger
          className="hidden sm:grid"
          onClick={() => onAction('delete', task)}
        />
      </div>
    </li>
  )
}

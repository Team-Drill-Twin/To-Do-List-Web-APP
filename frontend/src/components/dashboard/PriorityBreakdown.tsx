import { Link } from 'react-router'
import type { Task } from '../../types'
import { PRIORITIES } from '../../utils/tasks'
import { PriorityMark } from '../tasks/PriorityMark'

const BAR = { low: 'bg-low', medium: 'bg-[#e0902a]', high: 'bg-high' }

export function PriorityBreakdown({ tasks }: { tasks: Task[] }) {
  const open = tasks.filter((task) => !task.is_completed)
  return (
    <ul className="space-y-1 p-3">
      {[...PRIORITIES].reverse().map((priority) => {
        const count = open.filter((task) => task.priority === priority).length
        return (
          <li key={priority}>
            <Link
              to={`/tasks?status=open&priority=${priority}`}
              className="grid min-h-11 grid-cols-[5.5rem_1fr_1.5rem] items-center gap-3 rounded-lg px-2 hover:bg-canvas"
            >
              <span>
                <PriorityMark priority={priority} />
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-line">
                <span
                  className={`block h-full rounded-full ${BAR[priority]}`}
                  style={{ width: `${open.length ? (count / open.length) * 100 : 0}%` }}
                />
              </span>
              <span className="text-right text-sm font-semibold tabular-nums">{count}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

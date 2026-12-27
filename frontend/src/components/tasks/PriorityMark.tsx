import type { Priority } from '../../types'
import { PRIORITIES, PRIORITY_LABEL } from '../../utils/tasks'

const TONE: Record<Priority, string> = {
  low: 'bg-low-soft text-low',
  medium: 'bg-medium-soft text-medium',
  high: 'bg-high-soft text-high',
}

/** One, two or three filled bars, so priority reads without relying on colour. */
export function PriorityMark({ priority }: { priority: Priority }) {
  const level = PRIORITIES.indexOf(priority)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${TONE[priority]}`}
    >
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
        {[0, 1, 2].map((bar) => (
          <rect
            key={bar}
            x={bar * 4.5}
            y={8 - bar * 4}
            width="3"
            height={4 + bar * 4}
            rx="1"
            fill="currentColor"
            opacity={bar <= level ? 1 : 0.25}
          />
        ))}
      </svg>
      {PRIORITY_LABEL[priority]}
      <span className="sr-only"> priority</span>
    </span>
  )
}

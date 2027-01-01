/** The app name beside its mark, two overlapping ticks. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-2xl font-semibold text-white">
      <svg viewBox="0 0 28 20" className="h-5 w-7" fill="none" aria-hidden>
        <g strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 11l5 5L16.5 4" className="stroke-cyan" />
          <path d="M14 14.5l1.8 1.5L26 4" className="stroke-blue-light" />
        </g>
      </svg>
      To-Do List
    </span>
  )
}

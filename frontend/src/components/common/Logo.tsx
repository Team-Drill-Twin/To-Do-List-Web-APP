/** Two ticks side by side: the "twin" in Drill Twin. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-2xl font-semibold text-white">
      <svg viewBox="0 0 28 20" className="h-5 w-7" fill="none" aria-hidden>
        <g strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 11l5 5L16.5 4" className="stroke-cyan" />
          <path d="M14 14.5l1.8 1.5L26 4" className="stroke-[#6b8fff]" />
        </g>
      </svg>
      Drill Twin
    </span>
  )
}

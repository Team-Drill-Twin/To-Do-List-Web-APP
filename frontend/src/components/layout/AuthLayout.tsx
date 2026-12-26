import { Bell, CalendarDays, ListChecks } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '../common/Logo'

const POINTS = [
  { icon: ListChecks, text: 'Separate lists for coursework, projects and everything else.' },
  { icon: CalendarDays, text: 'A seven-day view of what’s due, with overdue work up front.' },
  { icon: Bell, text: 'Reminders attached to the task they’re about.' },
]

interface AuthLayoutProps {
  title: string
  intro: string
  footer: ReactNode
  children: ReactNode
}

export function AuthLayout({ title, intro, footer, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-navy lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <aside className="on-navy relative flex flex-col overflow-hidden px-6 py-6 text-white lg:p-14">
        <Logo />
        {/* The logo's twin ticks, drawn at the scale of the panel. */}
        <svg
          viewBox="0 0 28 20"
          fill="none"
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-20 hidden w-[46rem] opacity-25 lg:block"
        >
          <g strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 11l5 5L16.5 4" className="stroke-cyan" />
            <path d="M14 14.5l1.8 1.5L26 4" className="stroke-blue" />
          </g>
        </svg>
        <div className="relative my-auto hidden max-w-lg lg:block">
          <p className="font-display text-6xl leading-[0.98] font-semibold text-balance xl:text-7xl">
            Know what’s next. Get it done.
          </p>
          <ul className="mt-10 space-y-4 text-navy-text">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-cyan" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex flex-col rounded-t-3xl bg-panel px-6 py-10 lg:rounded-none lg:rounded-l-3xl lg:p-14">
        <div className="mx-auto w-full max-w-sm lg:my-auto">
          <h1 className="font-display text-4xl font-semibold">{title}</h1>
          <p className="mt-1.5 text-muted">{intro}</p>
          {children}
          <p className="mt-6 text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  )
}

import type { ReactNode } from 'react'

export function Panel({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-line bg-panel shadow-panel ${className}`}
    >
      {children}
    </section>
  )
}

interface PageHeaderProps {
  title: string
  description?: ReactNode
  children?: ReactNode
}

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="font-display text-4xl leading-none font-semibold wrap-anywhere sm:text-5xl">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

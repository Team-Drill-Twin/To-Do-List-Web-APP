const HAS_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i

/** The API stores UTC and returns it without an offset, so one is added here. */
export function parseUtc(value: string): Date {
  return new Date(HAS_OFFSET.test(value) ? value : `${value}Z`)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Formats a date for a datetime-local input, in the viewer's timezone. */
export function toInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Reads a datetime-local value as local time and returns a UTC ISO timestamp. */
export function fromInputValue(value: string): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** Whole calendar days from `now` to `date`; unaffected by daylight saving. */
export function dayOffset(date: Date, now: Date): number {
  const utcDay = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((utcDay(date) - utcDay(now)) / 86_400_000)
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function formatDay(date: Date, now: Date): string {
  const offset = dayOffset(date, now)
  if (offset === 0) return 'Today'
  if (offset === 1) return 'Tomorrow'
  if (offset === -1) return 'Yesterday'
  if (offset > 1 && offset < 7) return date.toLocaleDateString(undefined, { weekday: 'long' })
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

export function formatDateTime(date: Date, now: Date): string {
  return `${formatDay(date, now)}, ${formatTime(date)}`
}

/** 5 PM on the chosen day, or the end of the day once 5 PM has passed. */
export function duePreset(daysAhead: number, now: Date): Date {
  const due = addDays(startOfDay(now), daysAhead)
  due.setHours(17)
  if (due <= now) due.setHours(23, 59)
  return due
}

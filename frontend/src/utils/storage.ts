// For per-browser preferences only. Storage can be blocked or full, in which
// case the preference simply lasts until the page is closed.

export function readPreference(key: string): string | null {
  try {
    return localStorage.getItem(`drill-twin:${key}`)
  } catch {
    return null
  }
}

export function writePreference(key: string, value: string) {
  try {
    localStorage.setItem(`drill-twin:${key}`, value)
  } catch {
    // Nothing to do: the current page keeps working without it.
  }
}

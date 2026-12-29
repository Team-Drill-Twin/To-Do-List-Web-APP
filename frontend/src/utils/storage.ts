const PREFIX = 'todo-list:'

// For per-browser preferences only. Storage can be blocked or full, in which
// case the preference simply lasts until the page is closed.

export function readPreference(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

/** The full storage key, as seen in `storage` events. */
export const preferenceKey = (key: string) => PREFIX + key

export function writePreference(key: string, value: string) {
  try {
    localStorage.setItem(PREFIX + key, value)
  } catch {
    // Nothing to do: the current page keeps working without it.
  }
}

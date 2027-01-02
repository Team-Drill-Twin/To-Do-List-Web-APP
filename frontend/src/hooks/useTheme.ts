import { useSyncExternalStore } from 'react'
import { preferenceKey, readPreference, writePreference } from '../utils/storage'

export type Theme = 'system' | 'light' | 'dark'

const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function parse(value: string | null): Theme {
  return value === 'light' || value === 'dark' ? value : 'system'
}

let theme = parse(readPreference('theme'))

const resolve = () => theme === 'dark' || (theme === 'system' && systemDark.matches)

function apply() {
  document.documentElement.dataset.theme = resolve() ? 'dark' : 'light'
  listeners.forEach((listener) => listener())
}

systemDark.addEventListener('change', apply)
window.addEventListener('storage', (event) => {
  if (event.key !== preferenceKey('theme')) return
  theme = parse(event.newValue)
  apply()
})

function setTheme(next: Theme) {
  theme = next
  writePreference('theme', next)
  apply()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** The colour theme. "system" follows the device and keeps following it. */
export function useTheme() {
  const current = useSyncExternalStore(subscribe, () => theme)
  const isDark = useSyncExternalStore(subscribe, resolve)
  return { theme: current, isDark, setTheme }
}

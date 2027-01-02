import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react'
import { errorMessage, statusOf } from '../services/api'

interface Toast {
  id: number
  tone: 'success' | 'error'
  message: string
}

interface ToastApi {
  success: (message: string) => void
  /** Accepts any thrown value and shows a readable message for it. */
  failure: (error: unknown) => void
}

const ToastContext = createContext<ToastApi | null>(null)

let nextId = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (tone: Toast['tone'], message: string) => {
      const id = ++nextId
      setToasts((current) => [...current.slice(-2), { id, tone, message }])
      window.setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 3500)
    },
    [dismiss],
  )

  const value = useMemo<ToastApi>(
    () => ({
      success: (message) => show('success', message),
      failure: (error) => {
        // An expired session already leads to the login page, which explains it.
        if (statusOf(error) !== 401) show('error', errorMessage(error))
      },
    }),
    [show],
  )

  return (
    <ToastContext value={value}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 lg:bottom-6"
      >
        {toasts.map(({ id, tone, message }) => (
          <div
            key={id}
            className="on-navy pointer-events-auto flex max-w-md animate-rise items-center gap-3 rounded-xl border border-navy-line bg-navy py-1 pr-1 pl-4 text-sm text-white shadow-float"
          >
            {tone === 'success' ? (
              <CircleCheck className="size-5 shrink-0 text-cyan" aria-hidden />
            ) : (
              <CircleAlert className="size-5 shrink-0 text-navy-alert" aria-hidden />
            )}
            <span className="min-w-0 py-2 wrap-anywhere">{message}</span>
            <button
              type="button"
              onClick={() => dismiss(id)}
              aria-label="Dismiss message"
              className="grid size-10 shrink-0 place-items-center rounded-lg text-navy-text hover:text-white"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}

export function useToast(): ToastApi {
  const context = use(ToastContext)
  if (!context) throw new Error('useToast needs a ToastProvider')
  return context
}

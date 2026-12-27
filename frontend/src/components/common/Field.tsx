import { useId, type ReactNode } from 'react'

export const inputClass =
  'block min-h-11 w-full min-w-0 rounded-lg border border-field bg-panel px-3 text-base text-ink placeholder:text-muted hover:border-ink aria-invalid:border-high disabled:border-line disabled:bg-canvas disabled:text-muted sm:text-sm'

interface FieldProps {
  label: string
  hint?: string
  error?: string
  children: (props: {
    id: string
    'aria-invalid': boolean
    'aria-describedby': string | undefined
  }) => ReactNode
}

export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId()
  const noteId = `${id}-note`
  const note = error ?? hint
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': note ? noteId : undefined,
      })}
      {note && (
        <p id={noteId} className={`mt-1.5 text-sm ${error ? 'text-high' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

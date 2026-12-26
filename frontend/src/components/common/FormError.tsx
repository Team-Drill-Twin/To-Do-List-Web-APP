import { CircleAlert } from 'lucide-react'
import { errorMessage } from '../../services/api'

export function FormError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p role="alert" className="flex gap-2 rounded-lg bg-high-soft px-3 py-2.5 text-sm text-high">
      <CircleAlert className="mt-px size-4 shrink-0" aria-hidden />
      {typeof error === 'string' ? error : errorMessage(error)}
    </p>
  )
}

import type { UseMutationResult } from '@tanstack/react-query'
import { useToast } from '../../context/ToastContext'
import { Button } from './Button'
import { Dialog } from './Dialog'

interface ConfirmDialogProps {
  title: string
  message: string
  action: string
  cancelLabel?: string
  successMessage: string
  mutation: UseMutationResult<void, Error, number>
  id: number
  onClose: () => void
  onDone?: () => void
}

/** Asks before running a mutation that removes something. */
export function ConfirmDialog({
  title,
  message,
  action,
  cancelLabel = 'Cancel',
  successMessage,
  mutation,
  id,
  onClose,
  onDone,
}: ConfirmDialogProps) {
  const toast = useToast()

  async function confirm() {
    try {
      await mutation.mutateAsync(id)
      toast.success(successMessage)
      onClose()
      onDone?.()
    } catch (error) {
      toast.failure(error)
      onClose()
    }
  }

  return (
    <Dialog title={title} onClose={onClose} busy={mutation.isPending}>
      <p className="leading-relaxed text-muted wrap-anywhere">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={confirm} busy={mutation.isPending}>
          {action}
        </Button>
      </div>
    </Dialog>
  )
}

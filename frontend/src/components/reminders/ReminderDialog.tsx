import { useState, type FormEvent } from 'react'
import { useToast } from '../../context/ToastContext'
import { useNow } from '../../hooks/useNow'
import { useCreateReminder } from '../../hooks/useReminders'
import { useTasks } from '../../hooks/useTasks'
import { fromInputValue, toInputValue } from '../../utils/dates'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { Field, inputClass } from '../common/Field'
import { FormError } from '../common/FormError'

interface ReminderDialogProps {
  taskId?: number
  onClose: () => void
}

function timeError(iso: string | null): string | undefined {
  if (!iso) return 'Pick a date and time.'
  if (new Date(iso) <= new Date()) return 'Pick a time in the future.'
}

export function ReminderDialog({ taskId, onClose }: ReminderDialogProps) {
  const toast = useToast()
  const now = useNow()
  const { data: tasks, error: tasksError } = useTasks()
  const createReminder = useCreateReminder()
  const [chosen, setChosen] = useState(taskId)
  const [when, setWhen] = useState('')
  const [whenError, setWhenError] = useState<string>()

  // The backend only accepts reminders for open tasks.
  const openTasks = tasks?.filter((task) => !task.is_completed) ?? []
  const target = openTasks.some((task) => task.task_id === chosen) ? chosen : openTasks[0]?.task_id

  async function submit(event: FormEvent) {
    event.preventDefault()
    const remindAt = fromInputValue(when)
    const problem = timeError(remindAt)
    setWhenError(problem)
    if (problem || !remindAt || target === undefined) return
    try {
      await createReminder.mutateAsync({ task_id: target, remind_at: remindAt })
      toast.success('Reminder added')
      onClose()
    } catch {
      // The mutation keeps the error and the form shows it.
    }
  }

  return (
    <Dialog title="New reminder" onClose={onClose} busy={createReminder.isPending}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormError error={createReminder.error ?? tasksError} />
        <Field label="Task">
          {(field) => (
            <select
              {...field}
              disabled={openTasks.length === 0}
              value={target ?? ''}
              onChange={(event) => setChosen(Number(event.target.value))}
              className={inputClass}
            >
              {openTasks.map((task) => (
                <option key={task.task_id} value={task.task_id}>
                  {task.description}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Remind me at" hint="In your local time." error={whenError}>
          {(field) => (
            <input
              {...field}
              type="datetime-local"
              min={toInputValue(now)}
              value={when}
              onChange={(event) => {
                setWhen(event.target.value)
                setWhenError(undefined)
              }}
              className={inputClass}
            />
          )}
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={createReminder.isPending}>
            Cancel
          </Button>
          <Button type="submit" busy={createReminder.isPending} disabled={target === undefined}>
            Add reminder
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

import { AlarmClockPlus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useToast } from '../../context/ToastContext'
import { useLists, useSaveList } from '../../hooks/useLists'
import { useCreateTask, useUpdateTask } from '../../hooks/useTasks'
import type { Priority, Task, TaskChanges } from '../../types'
import { fromInputValue, parseUtc, toInputValue } from '../../utils/dates'
import { PRIORITIES, PRIORITY_LABEL } from '../../utils/tasks'
import { DESCRIPTION_MAX, LIST_NAME_MAX, validateText } from '../../utils/validation'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { Field, inputClass } from '../common/Field'
import { FormError } from '../common/FormError'
import { DueInput } from './DueInput'

interface TaskDialogProps {
  /** Present when editing. */
  task?: Task
  defaultListId?: number
  onClose: () => void
  onAction?: (action: 'remind' | 'delete') => void
}

export function TaskDialog({ task, defaultListId, onClose, onAction }: TaskDialogProps) {
  const toast = useToast()
  const lists = useLists()
  const saveList = useSaveList()
  const createTask = useCreateTask()
  const updateTask = useUpdateTask()

  const initialDue = task?.due_at ? toInputValue(parseUtc(task.due_at)) : ''
  const [description, setDescription] = useState(task?.description ?? '')
  const [chosenList, setChosenList] = useState(task?.list_id ?? defaultListId)
  const [newListName, setNewListName] = useState('')
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium')
  const [due, setDue] = useState(initialDue)
  const [submitted, setSubmitted] = useState(false)

  const needsFirstList = lists.data?.length === 0
  const listId = lists.data?.some((list) => list.id === chosenList)
    ? chosenList
    : lists.data?.[0]?.id

  const descriptionError = validateText(description, 'The task', DESCRIPTION_MAX)
  const listError = needsFirstList
    ? validateText(newListName, 'The list name', LIST_NAME_MAX)
    : undefined
  const busy = saveList.isPending || createTask.isPending || updateTask.isPending
  const error = saveList.error ?? createTask.error ?? updateTask.error ?? lists.error

  async function save() {
    const text = description.trim()
    if (task) {
      const changes: TaskChanges = {}
      if (text !== task.description) changes.description = text
      if (priority !== task.priority) changes.priority = priority
      if (due !== initialDue) changes.due_at = fromInputValue(due)
      if (Object.keys(changes).length > 0) {
        await updateTask.mutateAsync({ id: task.task_id, changes })
        toast.success('Task saved')
      }
      return
    }
    const target = needsFirstList
      ? await saveList.mutateAsync({ name: newListName.trim() })
      : listId!
    await createTask.mutateAsync({
      list_id: target,
      description: text,
      priority,
      due_at: fromInputValue(due),
    })
    toast.success('Task added')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (descriptionError || listError || !lists.data) return
    try {
      await save()
      onClose()
    } catch {
      // The mutation keeps the error and the form shows it.
    }
  }

  return (
    <Dialog title={task ? 'Edit task' : 'New task'} onClose={onClose} busy={busy}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormError error={error} />
        <Field label="Task" error={submitted ? descriptionError : undefined}>
          {(field) => (
            <textarea
              {...field}
              autoFocus
              rows={2}
              maxLength={DESCRIPTION_MAX}
              value={description}
              placeholder="What needs doing?"
              onChange={(event) => setDescription(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              className={`${inputClass} resize-none py-2.5 leading-relaxed`}
            />
          )}
        </Field>

        {needsFirstList ? (
          <Field
            label="Name your first list"
            hint="Every task belongs to a list."
            error={submitted ? listError : undefined}
          >
            {(field) => (
              <input
                {...field}
                maxLength={LIST_NAME_MAX}
                value={newListName}
                onChange={(event) => setNewListName(event.target.value)}
                className={inputClass}
              />
            )}
          </Field>
        ) : (
          <Field
            label="List"
            hint={task ? 'Tasks can’t be moved to another list yet.' : undefined}
          >
            {(field) => (
              <select
                {...field}
                disabled={Boolean(task) || !lists.data}
                value={listId ?? ''}
                onChange={(event) => setChosenList(Number(event.target.value))}
                className={inputClass}
              >
                {lists.data?.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Priority</legend>
          <div className="grid grid-cols-3 gap-2">
            {PRIORITIES.map((option) => (
              <label
                key={option}
                className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-field text-sm font-medium has-checked:border-blue has-checked:bg-blue-soft has-checked:text-blue-strong has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue"
              >
                <input
                  type="radio"
                  name="priority"
                  value={option}
                  checked={priority === option}
                  onChange={() => setPriority(option)}
                  className="sr-only"
                />
                {PRIORITY_LABEL[option]}
              </label>
            ))}
          </div>
        </fieldset>

        <DueInput value={due} onChange={setDue} />

        {onAction && task && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4 sm:hidden">
            {!task.is_completed && (
              <Button variant="ghost" icon={AlarmClockPlus} onClick={() => onAction('remind')}>
                Add reminder
              </Button>
            )}
            <Button
              variant="ghost"
              icon={Trash2}
              onClick={() => onAction('delete')}
              className="text-high"
            >
              Delete task
            </Button>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" busy={busy} disabled={!lists.data}>
            {task ? 'Save task' : 'Add task'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

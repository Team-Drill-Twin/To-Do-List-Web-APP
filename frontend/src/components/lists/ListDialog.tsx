import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useToast } from '../../context/ToastContext'
import { useSaveList } from '../../hooks/useLists'
import type { TaskList } from '../../types'
import { LIST_NAME_MAX, validateText } from '../../utils/validation'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { Field, inputClass } from '../common/Field'
import { FormError } from '../common/FormError'

interface ListDialogProps {
  /** Present when renaming. */
  list?: TaskList
  onClose: () => void
}

export function ListDialog({ list, onClose }: ListDialogProps) {
  const toast = useToast()
  const navigate = useNavigate()
  const saveList = useSaveList()
  const [name, setName] = useState(list?.name ?? '')
  const [submitted, setSubmitted] = useState(false)
  const nameError = validateText(name, 'The list name', LIST_NAME_MAX)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (nameError) return
    const trimmed = name.trim()
    // The API reports "not found" when a rename changes nothing.
    if (trimmed === list?.name) return onClose()
    try {
      const id = await saveList.mutateAsync({ id: list?.id, name: trimmed })
      toast.success(list ? 'List renamed' : 'List created')
      onClose()
      if (!list) void navigate(`/lists/${id}`)
    } catch {
      // The mutation keeps the error and the form shows it.
    }
  }

  return (
    <Dialog
      title={list ? 'Rename list' : 'New list'}
      onClose={onClose}
      busy={saveList.isPending}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormError error={saveList.error} />
        <Field label="List name" error={submitted ? nameError : undefined}>
          {(field) => (
            <input
              {...field}
              autoFocus
              maxLength={LIST_NAME_MAX}
              value={name}
              placeholder="Coursework, groceries, team project…"
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={saveList.isPending}>
            Cancel
          </Button>
          <Button type="submit" busy={saveList.isPending}>
            {list ? 'Rename list' : 'Create list'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

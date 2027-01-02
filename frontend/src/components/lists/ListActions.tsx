import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useDeleteList } from '../../hooks/useLists'
import type { TaskList } from '../../types'
import { IconButton } from '../common/Button'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { ListDialog } from './ListDialog'

/** Rename and delete buttons for a list, with their dialogs. */
export function ListActions({ list, onDeleted }: { list: TaskList; onDeleted?: () => void }) {
  const [open, setOpen] = useState<'rename' | 'delete' | null>(null)
  const deleteList = useDeleteList()
  const count = list.items.length
  const contents =
    count === 0 ? '' : count === 1 ? ' along with its 1 task' : ` along with its ${count} tasks`

  return (
    <>
      <IconButton
        icon={Pencil}
        label={`Rename ${list.name}`}
        title="Rename list"
        onClick={() => setOpen('rename')}
      />
      <IconButton
        icon={Trash2}
        label={`Delete ${list.name}`}
        title="Delete list"
        danger
        onClick={() => setOpen('delete')}
      />
      {open === 'rename' && <ListDialog list={list} onClose={() => setOpen(null)} />}
      {open === 'delete' && (
        <ConfirmDialog
          title="Delete this list?"
          message={`“${list.name}” will be removed for good${contents}.`}
          action="Delete list"
          successMessage="List deleted"
          mutation={deleteList}
          id={list.id}
          onClose={() => setOpen(null)}
          onDone={onDeleted}
        />
      )}
    </>
  )
}

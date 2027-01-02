import { createContext, use, useMemo, useState, type ReactNode } from 'react'
import { ListDialog } from '../components/lists/ListDialog'
import { TaskDialog } from '../components/tasks/TaskDialog'

interface ComposerApi {
  newTask: (listId?: number) => void
  newList: () => void
}

type Open = { kind: 'task'; listId?: number } | { kind: 'list' } | null

const ComposerContext = createContext<ComposerApi | null>(null)

/** Lets any screen open the "new task" and "new list" dialogs. */
export function ComposerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open>(null)
  const value = useMemo<ComposerApi>(
    () => ({
      newTask: (listId) => setOpen({ kind: 'task', listId }),
      newList: () => setOpen({ kind: 'list' }),
    }),
    [],
  )
  const close = () => setOpen(null)

  return (
    <ComposerContext value={value}>
      {children}
      {open?.kind === 'task' && <TaskDialog defaultListId={open.listId} onClose={close} />}
      {open?.kind === 'list' && <ListDialog onClose={close} />}
    </ComposerContext>
  )
}

export function useComposer(): ComposerApi {
  const context = use(ComposerContext)
  if (!context) throw new Error('useComposer needs a ComposerProvider')
  return context
}

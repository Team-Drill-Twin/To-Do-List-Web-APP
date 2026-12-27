import { Plus, SlidersHorizontal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useComposer } from '../../context/ComposerContext'
import { useToast } from '../../context/ToastContext'
import { useLists } from '../../hooks/useLists'
import { useCreateTask } from '../../hooks/useTasks'
import { DESCRIPTION_MAX } from '../../utils/validation'
import { Button, IconButton } from '../common/Button'

/** One-line task entry. With `listId` the list is fixed; otherwise it can be picked. */
export function QuickAdd({ listId }: { listId?: number }) {
  const toast = useToast()
  const { newTask } = useComposer()
  const { data: lists } = useLists()
  const createTask = useCreateTask()
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState<number>()

  if (!lists) return null

  if (lists.length === 0) {
    return (
      <Button icon={Plus} onClick={() => newTask()}>
        Add your first task
      </Button>
    )
  }

  const target =
    listId ?? (lists.some((list) => list.id === chosen) ? chosen! : lists[0].id)

  async function submit(event: FormEvent) {
    event.preventDefault()
    try {
      await createTask.mutateAsync({
        list_id: target,
        description: text.trim(),
        priority: 'medium',
        due_at: null,
      })
      setText('')
      toast.success('Task added')
    } catch (error) {
      toast.failure(error)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-panel p-1.5 shadow-panel focus-within:border-blue"
    >
      <input
        aria-label="New task"
        placeholder="Add a task"
        maxLength={DESCRIPTION_MAX}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className={`min-h-11 min-w-0 flex-1 rounded-lg px-3 placeholder:text-muted focus:outline-none ${
          listId === undefined ? 'basis-full sm:basis-48' : ''
        }`}
      />
      {listId === undefined && (
        <select
          aria-label="Add to list"
          value={target}
          onChange={(event) => setChosen(Number(event.target.value))}
          className="min-h-11 min-w-0 flex-1 truncate rounded-lg bg-canvas px-3 text-sm sm:max-w-40 sm:flex-none"
        >
          {lists.map((list) => (
            <option key={list.id} value={list.id}>
              {list.name}
            </option>
          ))}
        </select>
      )}
      <IconButton
        icon={SlidersHorizontal}
        label="Set priority and due date"
        onClick={() => newTask(target)}
        className="lg:size-11"
      />
      <Button type="submit" icon={Plus} busy={createTask.isPending} disabled={!text.trim()}>
        Add
      </Button>
    </form>
  )
}

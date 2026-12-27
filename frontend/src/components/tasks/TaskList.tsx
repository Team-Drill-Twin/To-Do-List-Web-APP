import { useState } from 'react'
import { useLists } from '../../hooks/useLists'
import { useDeleteTask } from '../../hooks/useTasks'
import type { Task } from '../../types'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { ReminderDialog } from '../reminders/ReminderDialog'
import { TaskDialog } from './TaskDialog'
import { TaskRow, type TaskAction } from './TaskRow'

interface TaskListProps {
  tasks: Task[]
  now: Date
  showList?: boolean
}

/** Renders tasks along with the dialogs their row actions open. */
export function TaskList({ tasks, now, showList = true }: TaskListProps) {
  const { data: lists } = useLists()
  const deleteTask = useDeleteTask()
  const [open, setOpen] = useState<{ action: TaskAction; task: Task } | null>(null)
  const close = () => setOpen(null)
  const listNames = new Map(lists?.map((list) => [list.id, list.name]))

  return (
    <>
      <ul>
        {tasks.map((task) => (
          <TaskRow
            key={task.task_id}
            task={task}
            now={now}
            listName={showList ? listNames.get(task.list_id) : undefined}
            onAction={(action, target) => setOpen({ action, task: target })}
          />
        ))}
      </ul>
      {open?.action === 'edit' && (
        <TaskDialog
          task={open.task}
          onClose={close}
          onAction={(action) => setOpen({ action, task: open.task })}
        />
      )}
      {open?.action === 'remind' && <ReminderDialog taskId={open.task.task_id} onClose={close} />}
      {open?.action === 'delete' && (
        <ConfirmDialog
          title="Delete this task?"
          message={`“${open.task.description}” and its reminders will be removed for good.`}
          action="Delete task"
          successMessage="Task deleted"
          mutation={deleteTask}
          id={open.task.task_id}
          onClose={close}
        />
      )}
    </>
  )
}

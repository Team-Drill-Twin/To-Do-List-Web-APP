import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { GripVertical } from 'lucide-react'
import type { Task } from '../../types'
import { TaskRow, type TaskAction } from './TaskRow'

interface RowProps {
  task: Task
  now: Date
  onAction: (action: TaskAction, task: Task) => void
}

function SortableRow({ task, now, onAction }: RowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.task_id })

  return (
    <TaskRow
      ref={setNodeRef}
      task={task}
      now={now}
      onAction={onAction}
      dragging={isDragging}
      style={{
        // Rows only move up and down, and keep their own height.
        transform: transform ? `translateY(${transform.y}px)` : undefined,
        transition,
      }}
      dragHandle={
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${task.description}`}
          title="Drag to reorder"
          className="grid h-11 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted hover:text-ink active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
      }
    />
  )
}

interface SortableTasksProps extends Omit<RowProps, 'task'> {
  tasks: Task[]
  onMove: (taskId: number, overId: number) => void
}

/** Open tasks that can be dragged by mouse, touch or keyboard, then completed ones. */
export function SortableTasks({ tasks, now, onAction, onMove }: SortableTasksProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const open = tasks.filter((task) => !task.is_completed)
  const done = tasks.filter((task) => task.is_completed)

  const name = (id: UniqueIdentifier) =>
    open.find((task) => task.task_id === id)?.description ?? 'Task'
  const place = (id: UniqueIdentifier) =>
    `position ${open.findIndex((task) => task.task_id === id) + 1} of ${open.length}`

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}, ${place(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} is now at ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)} dropped at ${place(over.id)}.` : `${name(active.id)} dropped.`,
    onDragCancel: ({ active }) => `${name(active.id)} is back where it was.`,
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over && over.id !== active.id) onMove(Number(active.id), Number(over.id))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Press space to pick up the task, use the up and down arrows to move it, and press space again to drop it. Press escape to cancel.',
        },
      }}
    >
      <ul>
        <SortableContext
          items={open.map((task) => task.task_id)}
          strategy={verticalListSortingStrategy}
        >
          {open.map((task) => (
            <SortableRow key={task.task_id} task={task} now={now} onAction={onAction} />
          ))}
        </SortableContext>
        {done.map((task) => (
          <TaskRow
            key={task.task_id}
            task={task}
            now={now}
            onAction={onAction}
            // Keeps completed tasks in line with the ones that have a handle.
            dragHandle={<span className="w-7 shrink-0" />}
          />
        ))}
      </ul>
    </DndContext>
  )
}

import { AlarmClock, AlarmClockOff, Info, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, IconButton } from '../../components/common/Button'
import { ConfirmDialog } from '../../components/common/ConfirmDialog'
import { PageHeader, Panel } from '../../components/common/Panel'
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States'
import { ReminderDialog } from '../../components/reminders/ReminderDialog'
import { useComposer } from '../../context/ComposerContext'
import { useNow } from '../../hooks/useNow'
import { useCancelReminder, useReminders } from '../../hooks/useReminders'
import { useTasks } from '../../hooks/useTasks'
import type { Reminder } from '../../types'
import { formatDateTime, parseUtc } from '../../utils/dates'

function statusLabel(reminder: Reminder, now: Date): { text: string; tone: string } {
  if (reminder.status === 'sent') return { text: 'Delivered', tone: 'bg-done-soft text-done' }
  if (reminder.status === 'cancelled') return { text: 'Cancelled', tone: 'bg-canvas text-muted' }
  return parseUtc(reminder.remind_at) <= now
    ? { text: 'Due now', tone: 'bg-medium-soft text-medium' }
    : { text: 'Scheduled', tone: 'bg-blue-soft text-link' }
}

interface SectionProps {
  title: string
  reminders: Reminder[]
  taskNames: Map<number, string>
  now: Date
  onCancel?: (reminder: Reminder) => void
}

function ReminderSection({ title, reminders, taskNames, now, onCancel }: SectionProps) {
  if (reminders.length === 0) return null
  return (
    <section>
      <h2 className="mb-2 font-display text-2xl font-semibold">{title}</h2>
      <Panel>
        <ul>
          {reminders.map((reminder) => {
            const status = statusLabel(reminder, now)
            const when = parseUtc(reminder.remind_at)
            return (
              <li
                key={reminder.reminder_id}
                className={`flex min-h-18 items-center gap-3 border-b border-line py-3 pl-4 last:border-0 sm:pl-5 ${
                  onCancel ? 'pr-2' : 'pr-4 sm:pr-5'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium wrap-anywhere">
                    {taskNames.get(reminder.task_id) ?? 'Task'}
                  </p>
                  <time
                    dateTime={when.toISOString()}
                    title={when.toLocaleString()}
                    className="text-sm text-muted"
                  >
                    {formatDateTime(when, now)}
                  </time>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${status.tone}`}
                >
                  {status.text}
                </span>
                {onCancel && (
                  <IconButton
                    icon={AlarmClockOff}
                    label={`Cancel reminder for ${taskNames.get(reminder.task_id) ?? 'task'}`}
                    title="Cancel reminder"
                    danger
                    onClick={() => onCancel(reminder)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      </Panel>
    </section>
  )
}

export function RemindersPage() {
  const now = useNow()
  const { data: reminders, error, isPending, refetch } = useReminders()
  const { data: tasks } = useTasks()
  const { newTask } = useComposer()
  const cancelReminder = useCancelReminder()
  const [creating, setCreating] = useState(false)
  const [cancelling, setCancelling] = useState<Reminder | null>(null)

  const taskNames = new Map(tasks?.map((task) => [task.task_id, task.description]))
  const hasOpenTask = tasks?.some((task) => !task.is_completed) ?? false
  const pending = reminders?.filter((reminder) => reminder.status === 'pending') ?? []
  const past = reminders?.filter((reminder) => reminder.status !== 'pending').reverse() ?? []

  return (
    <>
      <PageHeader title="Reminders">
        <Button icon={Plus} onClick={() => setCreating(true)} disabled={!hasOpenTask}>
          New reminder
        </Button>
      </PageHeader>

      <p className="mb-6 flex gap-2.5 rounded-xl bg-blue-soft px-4 py-3 text-sm leading-relaxed">
        <Info className="mt-0.5 size-4 shrink-0 text-link" aria-hidden />
        <span>
          Reminders show up under Notifications here in the app, within a couple of minutes of the
          time you set. There are no emails, sounds or push alerts.
        </span>
      </p>

      {isPending ? (
        <Skeleton rows={4} />
      ) : !reminders ? (
        <Panel>
          <ErrorState error={error} onRetry={() => void refetch()} />
        </Panel>
      ) : reminders.length === 0 ? (
        <Panel>
          <EmptyState
            icon={AlarmClock}
            title="No reminders"
            message={
              hasOpenTask
                ? 'Pick a task and a time, and it will be listed here.'
                : 'Reminders belong to open tasks, so add a task first.'
            }
          >
            {hasOpenTask ? (
              <Button icon={Plus} onClick={() => setCreating(true)}>
                New reminder
              </Button>
            ) : (
              <Button icon={Plus} onClick={() => newTask()}>
                New task
              </Button>
            )}
          </EmptyState>
        </Panel>
      ) : (
        <div className="space-y-8">
          <ReminderSection
            title="Coming up"
            reminders={pending}
            taskNames={taskNames}
            now={now}
            onCancel={setCancelling}
          />
          <ReminderSection title="History" reminders={past} taskNames={taskNames} now={now} />
        </div>
      )}

      {creating && <ReminderDialog onClose={() => setCreating(false)} />}
      {cancelling && (
        <ConfirmDialog
          title="Cancel this reminder?"
          message={`You won’t be reminded about “${taskNames.get(cancelling.task_id) ?? 'this task'}”. It stays under History, and the task itself isn’t affected.`}
          action="Cancel reminder"
          cancelLabel="Keep reminder"
          successMessage="Reminder cancelled"
          mutation={cancelReminder}
          id={cancelling.reminder_id}
          onClose={() => setCancelling(null)}
        />
      )}
    </>
  )
}

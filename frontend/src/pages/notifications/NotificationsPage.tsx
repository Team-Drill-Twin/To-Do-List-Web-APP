import { BellOff, Check, CheckCheck } from 'lucide-react'
import { Button } from '../../components/common/Button'
import { PageHeader, Panel } from '../../components/common/Panel'
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States'
import { useMarkRead, useNotifications } from '../../hooks/useNotifications'
import { useNow } from '../../hooks/useNow'
import type { Notification } from '../../types'
import { formatDateTime, parseUtc } from '../../utils/dates'

function NotificationRow({ item, now }: { item: Notification; now: Date }) {
  const markRead = useMarkRead()
  const created = parseUtc(item.created_at)
  return (
    <li
      className={`flex items-center gap-3 border-b border-line py-3 pr-2 pl-4 last:border-0 sm:pl-5 ${
        item.is_read ? '' : 'bg-blue-soft/50'
      }`}
    >
      <span
        className={`size-2.5 shrink-0 rounded-full ${item.is_read ? 'bg-line' : 'bg-blue'}`}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className={`wrap-anywhere ${item.is_read ? 'text-muted' : 'font-medium'}`}>
          {!item.is_read && <span className="sr-only">Unread: </span>}
          {item.message}
        </p>
        <time
          dateTime={created.toISOString()}
          title={created.toLocaleString()}
          className="text-sm text-muted"
        >
          {formatDateTime(created, now)}
        </time>
      </div>
      {!item.is_read && (
        <Button
          variant="ghost"
          icon={Check}
          busy={markRead.isPending}
          onClick={() => markRead.mutate([item.notification_id])}
        >
          Mark as read
        </Button>
      )}
    </li>
  )
}

export function NotificationsPage() {
  const now = useNow()
  const { data: items, error, isPending, refetch } = useNotifications()
  const markAll = useMarkRead()
  const unread = items?.filter((item) => !item.is_read).map((item) => item.notification_id) ?? []

  return (
    <>
      <PageHeader
        title="Notifications"
        description={unread.length > 0 ? `${unread.length} unread.` : undefined}
      >
        {unread.length > 1 && (
          <Button
            variant="secondary"
            icon={CheckCheck}
            busy={markAll.isPending}
            onClick={() => markAll.mutate(unread)}
          >
            Mark all as read
          </Button>
        )}
      </PageHeader>
      {isPending ? (
        <Skeleton rows={4} />
      ) : (
        <Panel className="overflow-hidden">
          {!items ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={BellOff}
              title="No notifications"
              message="When a reminder is delivered, it appears here."
            />
          ) : (
            <ul>
              {items.map((item) => (
                <NotificationRow key={item.notification_id} item={item} now={now} />
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  )
}

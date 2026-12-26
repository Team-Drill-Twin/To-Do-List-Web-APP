import { ChevronLeft, SearchX } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeader, Panel } from '../../components/common/Panel'
import { ProgressBar } from '../../components/common/ProgressBar'
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States'
import { ListActions } from '../../components/lists/ListActions'
import { TaskBoard } from '../../components/tasks/TaskBoard'
import { useLists } from '../../hooks/useLists'
import { listProgress } from '../../utils/lists'

export function ListPage() {
  const { listId } = useParams()
  const navigate = useNavigate()
  const { data: lists, error, isPending, refetch } = useLists()

  if (isPending) return <Skeleton rows={6} />
  if (!lists) {
    return (
      <Panel>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Panel>
    )
  }

  const list = lists.find((candidate) => String(candidate.id) === listId)
  if (!list) {
    return (
      <Panel>
        <EmptyState
          icon={SearchX}
          title="This list isn’t in your account"
          message="It may have been deleted, or the link may belong to someone else."
        >
          <Link to="/lists" className="font-semibold text-blue-strong underline underline-offset-4">
            See your lists
          </Link>
        </EmptyState>
      </Panel>
    )
  }

  const { open, done, total, percent } = listProgress(list)

  return (
    <>
      <Link
        to="/lists"
        className="mb-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-muted hover:text-ink"
      >
        <ChevronLeft className="size-4" aria-hidden />
        My lists
      </Link>
      <PageHeader
        title={list.name}
        description={`${open} open, ${done} of ${total} completed.`}
      >
        <ListActions list={list} onDeleted={() => void navigate('/lists', { replace: true })} />
      </PageHeader>
      <div className="-mt-2 mb-6">
        <ProgressBar percent={percent} label={`${list.name} progress`} />
      </div>
      <TaskBoard key={list.id} listId={list.id} />
    </>
  )
}

import { Plus, Rows3 } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../components/common/Button'
import { PageHeader, Panel } from '../../components/common/Panel'
import { ProgressBar } from '../../components/common/ProgressBar'
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States'
import { ListActions } from '../../components/lists/ListActions'
import { useComposer } from '../../context/ComposerContext'
import { useLists } from '../../hooks/useLists'
import type { TaskList } from '../../types'
import { listProgress } from '../../utils/lists'

function ListCard({ list }: { list: TaskList }) {
  const { total, done, open, percent } = listProgress(list)
  const preview = list.items.filter((item) => !item.done).slice(0, 3)

  return (
    <li className="flex min-w-0 flex-col rounded-2xl border border-line bg-panel p-5 shadow-panel transition-colors focus-within:border-blue hover:border-field">
      <div className="flex items-start gap-1">
        <h2 className="min-w-0 flex-1 py-1 text-lg leading-snug font-semibold wrap-anywhere">
          <Link to={`/lists/${list.id}`} className="underline-offset-4 hover:underline">
            {list.name}
          </Link>
        </h2>
        <div className="-mt-1 -mr-2 flex">
          <ListActions list={list} />
        </div>
      </div>
      <p className="text-sm text-muted">
        {open} open {open === 1 ? 'task' : 'tasks'}
      </p>
      <ul className="my-4 flex-1 space-y-1.5 text-sm">
        {preview.map((item) => (
          <li key={item.id} className="truncate">
            {item.text}
          </li>
        ))}
        {open > preview.length && (
          <li className="text-muted">and {open - preview.length} more</li>
        )}
        {total === 0 && <li className="text-muted">Nothing here yet.</li>}
        {total > 0 && open === 0 && <li className="text-done">Everything’s completed.</li>}
      </ul>
      <ProgressBar percent={percent} label={`${list.name} progress`} />
      <p className="mt-2 text-sm text-muted tabular-nums">
        {done} of {total} completed
      </p>
    </li>
  )
}

export function ListsPage() {
  const { data: lists, error, isPending, refetch } = useLists()
  const { newList } = useComposer()

  return (
    <>
      <PageHeader title="My lists" description="One list per project, class or errand run.">
        <Button icon={Plus} onClick={newList}>
          New list
        </Button>
      </PageHeader>
      {isPending ? (
        <Skeleton rows={3} className="h-40" />
      ) : !lists ? (
        <Panel>
          <ErrorState error={error} onRetry={() => void refetch()} />
        </Panel>
      ) : lists.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Rows3}
            title="No lists yet"
            message="Tasks live in lists. Make one for whatever you’re working on now."
          >
            <Button icon={Plus} onClick={newList}>
              New list
            </Button>
          </EmptyState>
        </Panel>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lists.map((list) => (
            <ListCard key={list.id} list={list} />
          ))}
        </ul>
      )}
    </>
  )
}

import { Plus } from 'lucide-react'
import { Button } from '../../components/common/Button'
import { PageHeader } from '../../components/common/Panel'
import { TaskBoard } from '../../components/tasks/TaskBoard'
import { useComposer } from '../../context/ComposerContext'

export function TasksPage() {
  const { newTask } = useComposer()
  return (
    <>
      <PageHeader title="My tasks" description="Every task across all your lists.">
        <Button icon={Plus} onClick={() => newTask()} className="max-lg:hidden">
          New task
        </Button>
      </PageHeader>
      <TaskBoard />
    </>
  )
}

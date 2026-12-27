import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { Panel } from '../components/common/Panel'
import { EmptyState } from '../components/common/States'

export function NotFoundPage() {
  return (
    <Panel>
      <EmptyState
        icon={Compass}
        title="There’s no page here"
        message="The address may be mistyped, or the page has moved."
      >
        <Link to="/" className="font-semibold text-blue-strong underline underline-offset-4">
          Go to the dashboard
        </Link>
      </EmptyState>
    </Panel>
  )
}

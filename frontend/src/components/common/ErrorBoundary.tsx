import { Component, type ReactNode } from 'react'
import { Button } from './Button'

/** Shows a way back when rendering fails, instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert" className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <h1 className="font-display text-4xl font-semibold">This page stopped working</h1>
          <p className="mt-2 mb-6 text-muted">Your saved lists and tasks aren’t affected.</p>
          <Button onClick={() => window.location.assign('/')}>Reload To-Do List</Button>
        </div>
      </main>
    )
  }
}

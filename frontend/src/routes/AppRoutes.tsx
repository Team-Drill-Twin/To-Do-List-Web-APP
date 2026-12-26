import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { Button } from '../components/common/Button'
import { Logo } from '../components/common/Logo'
import { AppLayout } from '../components/layout/AppLayout'
import { useAuth } from '../context/AuthContext'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { ListPage } from '../pages/lists/ListPage'
import { ListsPage } from '../pages/lists/ListsPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { NotificationsPage } from '../pages/notifications/NotificationsPage'
import { RemindersPage } from '../pages/reminders/RemindersPage'
import { TasksPage } from '../pages/tasks/TasksPage'
import { UpcomingPage } from '../pages/tasks/UpcomingPage'
import { errorMessage } from '../services/api'

/** Holds every route until the backend has said whether a session exists. */
function SessionGate() {
  const { status, error, retry } = useAuth()
  if (status === 'signed-in' || status === 'signed-out') return <Outlet />

  return (
    <main className="on-navy grid min-h-dvh place-items-center bg-navy p-6 text-center text-white">
      {status === 'loading' ? (
        <div role="status" aria-label="Loading" className="animate-pulse">
          <Logo />
        </div>
      ) : (
        <div role="alert">
          <Logo />
          <p className="mt-6 mb-5 text-navy-text">{errorMessage(error)}</p>
          <Button onClick={retry}>Try again</Button>
        </div>
      )}
    </main>
  )
}

function RequireSession() {
  const { status, endedBy } = useAuth()
  const location = useLocation()
  if (status === 'signed-in') return <Outlet />
  // After a log out the next person to log in starts on the dashboard.
  const state = endedBy === 'logout' ? null : { from: location }
  return <Navigate to="/login" replace state={state} />
}

function RequireGuest() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'signed-out') return <Outlet />
  const from = location.state?.from
  return <Navigate to={from ? `${from.pathname}${from.search}${from.hash}` : '/'} replace />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SessionGate />}>
        <Route element={<RequireGuest />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<RequireSession />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/upcoming" element={<UpcomingPage />} />
            <Route path="/lists" element={<ListsPage />} />
            <Route path="/lists/:listId" element={<ListPage />} />
            <Route path="/reminders" element={<RemindersPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}

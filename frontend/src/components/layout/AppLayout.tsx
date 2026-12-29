import {
  AlarmClock,
  Bell,
  CalendarDays,
  CircleUserRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Moon,
  Plus,
  Rows3,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { ComposerProvider, useComposer } from '../../context/ComposerContext'
import { useToast } from '../../context/ToastContext'
import { useLists } from '../../hooks/useLists'
import { useNotifications } from '../../hooks/useNotifications'
import { useTheme } from '../../hooks/useTheme'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { Logo } from '../common/Logo'
import { ThemePicker } from './ThemePicker'

interface Destination {
  to: string
  label: string
  icon: LucideIcon
}

const DASHBOARD: Destination = { to: '/', label: 'Dashboard', icon: LayoutDashboard }
const TASKS: Destination = { to: '/tasks', label: 'My tasks', icon: ListChecks }
const LISTS: Destination = { to: '/lists', label: 'My lists', icon: Rows3 }
const UPCOMING: Destination = { to: '/upcoming', label: 'Upcoming', icon: CalendarDays }
const REMINDERS: Destination = { to: '/reminders', label: 'Reminders', icon: AlarmClock }
const NOTIFICATIONS: Destination = { to: '/notifications', label: 'Notifications', icon: Bell }

function useUnreadCount() {
  const { data } = useNotifications()
  return data?.filter((item) => !item.is_read).length ?? 0
}

function useLogout() {
  const { logout } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    try {
      await logout()
    } catch (error) {
      toast.failure(error)
      setBusy(false)
    }
  }
  return { run, busy }
}

function SidebarLink({ to, label, icon: Icon, badge = 0 }: Destination & { badge?: number }) {
  return (
    <NavLink
      to={to}
      end={to === '/' || to === '/lists'}
      className={({ isActive }) =>
        `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
          isActive ? 'bg-blue text-white' : 'text-navy-text hover:bg-navy-raised hover:text-white'
        }`
      }
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      {label}
      {badge > 0 && (
        <span className="ml-auto rounded-full bg-cyan px-2 text-xs leading-5 font-bold text-navy">
          {badge}
          <span className="sr-only"> unread</span>
        </span>
      )}
    </NavLink>
  )
}

function Sidebar() {
  const { user } = useAuth()
  const { newList } = useComposer()
  const { data: lists } = useLists()
  const logout = useLogout()
  const unread = useUnreadCount()
  const { isDark, setTheme } = useTheme()
  const [accountOpen, setAccountOpen] = useState(false)
  const themeLabel = isDark ? 'Use light mode' : 'Use dark mode'
  const ThemeIcon = isDark ? Sun : Moon

  return (
    <>
      <aside className="on-navy fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-navy bg-navy text-white lg:flex dark:border-navy-raised">
        <Link to="/" className="mx-4 mt-5 mb-7 self-start rounded-md px-2 py-1">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col px-3">
          <div className="space-y-0.5">
            {[DASHBOARD, TASKS, LISTS, UPCOMING, REMINDERS].map((item) => (
              <SidebarLink key={item.to} {...item} />
            ))}
            <SidebarLink {...NOTIFICATIONS} badge={unread} />
          </div>

          <div className="mt-7 mb-1 flex items-center justify-between pl-3">
            <h2 className="text-sm font-semibold">Lists</h2>
            <button
              type="button"
              onClick={newList}
              aria-label="New list"
              title="New list"
              className="grid size-9 place-items-center rounded-lg text-navy-text hover:bg-navy-raised hover:text-white"
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
          <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pb-4">
            {lists?.map((list) => (
              <li key={list.id}>
                <NavLink
                  to={`/lists/${list.id}`}
                  className={({ isActive }) =>
                    `flex min-h-9 items-center justify-between gap-3 rounded-lg px-3 text-sm ${
                      isActive
                        ? 'bg-navy-raised font-semibold text-white'
                        : 'text-navy-text hover:bg-navy-raised hover:text-white'
                    }`
                  }
                >
                  <span className="truncate">{list.name}</span>
                  <span className="tabular-nums">
                    {list.items.filter((item) => !item.done).length}
                    <span className="sr-only"> open</span>
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center border-t border-navy-line p-3">
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            aria-label="Account"
            title={user?.email}
            className="min-h-10 min-w-0 flex-1 truncate rounded-lg px-3 text-left text-sm text-navy-text hover:bg-navy-raised hover:text-white"
          >
            {user?.email}
          </button>
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={themeLabel}
            title={themeLabel}
            className="grid size-10 shrink-0 place-items-center rounded-lg text-navy-text hover:bg-navy-raised hover:text-white"
          >
            <ThemeIcon className="size-[18px]" aria-hidden />
          </button>
          <button
            type="button"
            onClick={logout.run}
            disabled={logout.busy}
            aria-label="Log out"
            title="Log out"
            className="grid size-10 shrink-0 place-items-center rounded-lg text-navy-text hover:bg-navy-raised hover:text-white disabled:opacity-50"
          >
            <LogOut className="size-[18px]" aria-hidden />
          </button>
        </div>
      </aside>
      {accountOpen && <AccountDialog onClose={() => setAccountOpen(false)} />}
    </>
  )
}

function AccountDialog({ onClose }: { onClose: () => void }) {
  const { user } = useAuth()
  const logout = useLogout()
  return (
    <Dialog title="Account" onClose={onClose} busy={logout.busy}>
      <p className="text-sm text-muted">Logged in as</p>
      <p className="font-semibold wrap-anywhere">{user?.email}</p>
      <ThemePicker />
      <Button
        variant="secondary"
        icon={LogOut}
        onClick={logout.run}
        busy={logout.busy}
        className="mt-6 w-full"
      >
        Log out
      </Button>
    </Dialog>
  )
}

function MobileTopBar() {
  const [accountOpen, setAccountOpen] = useState(false)
  const unread = useUnreadCount()
  const iconClass =
    'relative grid size-11 place-items-center rounded-lg text-navy-text hover:text-white aria-[current=page]:text-cyan'

  return (
    <>
      <header className="on-navy sticky top-0 z-20 flex h-14 items-center justify-between bg-navy pr-2 pl-4 lg:hidden">
        <Link to="/" className="rounded-md">
          <Logo />
        </Link>
        <div className="flex">
          <NavLink to="/reminders" aria-label="Reminders" className={iconClass}>
            <AlarmClock className="size-5" aria-hidden />
          </NavLink>
          <NavLink
            to="/notifications"
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            className={iconClass}
          >
            <Bell className="size-5" aria-hidden />
            {unread > 0 && (
              <span className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-navy bg-cyan" />
            )}
          </NavLink>
          <button
            type="button"
            aria-label="Account"
            onClick={() => setAccountOpen(true)}
            className={iconClass}
          >
            <CircleUserRound className="size-5" aria-hidden />
          </button>
        </div>
      </header>
      {accountOpen && <AccountDialog onClose={() => setAccountOpen(false)} />}
    </>
  )
}

function TabLink({ to, label, icon: Icon }: Destination) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className="flex min-h-15 flex-col items-center justify-center gap-1 text-xs font-medium text-muted aria-[current=page]:text-link"
    >
      <Icon className="size-5" aria-hidden />
      {label}
    </NavLink>
  )
}

function MobileTabBar() {
  const { newTask } = useComposer()
  const { listId } = useParams()
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <TabLink {...DASHBOARD} />
      <TabLink {...TASKS} label="Tasks" />
      <button
        type="button"
        aria-label="New task"
        onClick={() => newTask(listId ? Number(listId) : undefined)}
        className="grid place-items-center"
      >
        <span className="grid size-12 place-items-center rounded-2xl bg-blue text-white">
          <Plus className="size-6" aria-hidden />
        </span>
      </button>
      <TabLink {...UPCOMING} />
      <TabLink {...LISTS} label="Lists" />
    </nav>
  )
}

export function AppLayout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <ComposerProvider>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-panel focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="lg:pl-64">
        <MobileTopBar />
        <main id="content" className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
        <MobileTabBar />
      </div>
    </ComposerProvider>
  )
}

import { useQuery, useQueryClient, type Query } from '@tanstack/react-query'
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setUnauthorizedListener } from '../services/api'
import * as authService from '../services/auth'
import type { Credentials, User } from '../types'

type AuthStatus = 'loading' | 'error' | 'signed-in' | 'signed-out'

type SessionEnd = 'expiry' | 'logout'

interface AuthApi {
  status: AuthStatus
  user: User | null
  error: unknown
  /** How the last session on this page ended, if one did. */
  endedBy: SessionEnd | null
  retry: () => void
  login: (credentials: Credentials) => Promise<void>
  signup: (credentials: Credentials) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthApi | null>(null)

const ME = ['me']
const isUserData = (query: Query) => query.queryKey[0] !== ME[0]

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [endedBy, setEndedBy] = useState<SessionEnd | null>(null)

  const me = useQuery({
    queryKey: ME,
    staleTime: 0,
    queryFn: async () => {
      const previous = queryClient.getQueryData<User | null>(ME)
      const user = await authService.fetchCurrentUser()
      // Another tab may have switched accounts; never mix two users' data.
      if (previous && user && previous.user_id !== user.user_id) {
        void queryClient.resetQueries({ predicate: isUserData })
      }
      if (previous && !user) setEndedBy('expiry')
      return user
    },
  })

  const endSession = useCallback(
    (reason: SessionEnd) => {
      setEndedBy(reason)
      queryClient.setQueryData(ME, null)
      queryClient.removeQueries({ predicate: isUserData })
    },
    [queryClient],
  )

  useEffect(() => {
    setUnauthorizedListener(() => endSession('expiry'))
    return () => setUnauthorizedListener(null)
  }, [endSession])

  const { data, error, isPending, refetch } = me

  const value = useMemo<AuthApi>(() => {
    const startSession = async (request: Promise<void>) => {
      await request
      const user = await authService.fetchCurrentUser()
      if (!user) throw new Error('The session cookie was not accepted')
      queryClient.removeQueries({ predicate: isUserData })
      setEndedBy(null)
      queryClient.setQueryData(ME, user)
    }

    return {
      status: data ? 'signed-in' : isPending ? 'loading' : data === null ? 'signed-out' : 'error',
      user: data ?? null,
      error,
      endedBy,
      retry: () => void refetch(),
      login: (credentials) => startSession(authService.login(credentials)),
      signup: (credentials) => startSession(authService.signup(credentials)),
      logout: async () => {
        await authService.logout()
        endSession('logout')
      },
    }
  }, [data, error, isPending, refetch, endedBy, queryClient, endSession])

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): AuthApi {
  const context = use(AuthContext)
  if (!context) throw new Error('useAuth needs an AuthProvider')
  return context
}

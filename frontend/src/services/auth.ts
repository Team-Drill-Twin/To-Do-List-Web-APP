import type { Credentials, User } from '../types'
import { api, statusOf } from './api'

/** Resolves to null when nobody is signed in; other failures reject. */
export async function fetchCurrentUser(): Promise<User | null> {
  try {
    const { data } = await api.get<User | null>('/api/auth/me')
    return data
  } catch (error) {
    if (statusOf(error) === 401) return null
    throw error
  }
}

export async function login(credentials: Credentials) {
  await api.post('/api/login', credentials)
}

export async function signup(credentials: Credentials) {
  await api.post('/api/signup', credentials)
}

export async function logout() {
  try {
    await api.post('/api/logout')
  } catch (error) {
    // The session was already gone, which is the outcome we wanted.
    if (statusOf(error) !== 401) throw error
  }
}

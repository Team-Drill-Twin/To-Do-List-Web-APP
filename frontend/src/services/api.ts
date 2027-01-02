import axios, { AxiosError } from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  withCredentials: true,
  timeout: 15_000,
})

// The backend answers 415 to any write without a JSON content type, and Axios
// drops that header when there is no body, so empty writes send an empty object.
api.interceptors.request.use((config) => {
  if (config.method && config.method !== 'get') {
    config.data ??= {}
    config.headers.set('Content-Type', 'application/json')
  }
  return config
})

type UnauthorizedListener = () => void
let onUnauthorized: UnauthorizedListener | null = null

export function setUnauthorizedListener(listener: UnauthorizedListener | null) {
  onUnauthorized = listener
}

// On these a 401 is an ordinary answer: wrong password, or nobody signed in yet.
const AUTH_ENDPOINTS = ['/api/login', '/api/signup', '/api/logout', '/api/auth/me']

api.interceptors.response.use(undefined, (error: unknown) => {
  if (statusOf(error) === 401 && !AUTH_ENDPOINTS.includes((error as AxiosError).config?.url ?? '')) {
    onUnauthorized?.()
  }
  return Promise.reject(error)
})

export function statusOf(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

/** Turns any request failure into a sentence that is safe to show. */
export function errorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) return 'Something went wrong. Try again.'
  if (!error.response) {
    return error.code === AxiosError.ECONNABORTED
      ? 'The server took too long to answer. Try again.'
      : 'Can’t reach the server. Check your connection and try again.'
  }
  const { status, data } = error.response
  if (status >= 500) return 'The server had a problem. Try again in a moment.'
  if (status === 401) return 'Your session ended. Log in to carry on.'
  // Validation failures carry field internals; only the plain message is for users.
  const message = (data as { error?: unknown } | undefined)?.error
  return typeof message === 'string' && message ? message : 'That request didn’t work. Try again.'
}

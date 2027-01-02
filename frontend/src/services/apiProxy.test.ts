import { describe, expect, it, vi } from 'vitest'
import { forwardApiRequest } from './apiProxy'

describe('same-origin API proxy', () => {
  it('forwards the API path, query, cookie, origin, and response cookies', async () => {
    const upstreamResponse = new Response('{"ok":true}', {
      headers: [
        ['content-type', 'application/json'],
        ['set-cookie', 'sid=session; HttpOnly; Secure; SameSite=None; Path=/'],
      ],
    })
    upstreamResponse.headers.append(
      'set-cookie',
      'preference=value; Secure; Path=/',
    )
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(upstreamResponse)
    const request = new Request(
      'https://app.example/api?__api_path=auth%2Fme&view=all',
      {
        headers: {
          cookie: 'sid=session',
          origin: 'https://app.example',
        },
      },
    )

    const response = await forwardApiRequest(
      request,
      'https://backend.example.invalid',
      fetcher,
    )

    const [target, init] = fetcher.mock.calls[0]
    expect(target).toBeInstanceOf(URL)
    expect(String(target)).toBe('https://backend.example.invalid/api/auth/me?view=all')
    expect(new Headers(init?.headers).get('cookie')).toBe('sid=session')
    expect(new Headers(init?.headers).get('origin')).toBe('https://app.example')
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(response.headers.getSetCookie()).toHaveLength(2)
    await expect(response.json()).resolves.toEqual({ ok: true })
  })

  it('forwards POST methods and request bodies', async () => {
    const body = JSON.stringify({ name: 'New list' })
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('created', { status: 201 }),
    )
    const request = new Request(
      'https://app.example/api?__api_path=lists',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      },
    )

    const response = await forwardApiRequest(
      request,
      'https://backend.example.invalid',
      fetcher,
    )

    const [target, init] = fetcher.mock.calls[0]
    expect(String(target)).toBe('https://backend.example.invalid/api/lists')
    expect(init?.method).toBe('POST')
    await expect(new Response(init?.body ?? null).text()).resolves.toBe(body)
    expect(response.status).toBe(201)
  })

  it('rejects invalid route segments before forwarding', async () => {
    const fetcher = vi.fn<typeof fetch>()
    const request = new Request(
      'https://app.example/api?__api_path=tasks%2F..%2Fusers',
    )

    const response = await forwardApiRequest(
      request,
      'https://backend.example.invalid',
      fetcher,
    )

    expect(response.status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('rejects an empty API path before forwarding', async () => {
    const fetcher = vi.fn<typeof fetch>()
    const request = new Request(
      'https://app.example/api?__api_path=',
    )

    const response = await forwardApiRequest(
      request,
      'https://backend.example.invalid',
      fetcher,
    )

    expect(response.status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
  })
})

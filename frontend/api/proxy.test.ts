import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import apiProxy from './proxy'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Vercel API proxy', () => {
  it('routes API requests before the SPA fallback', () => {
    const config = JSON.parse(
      readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'),
    ) as {
      rewrites: Array<{ source: string; destination: string }>
    }

    expect(config.rewrites[0]).toEqual({
      source: '/api/:path*',
      destination: '/api/proxy?__api_path=:path*',
    })
    expect(config.rewrites[1]).toEqual({
      source: '/:path*',
      destination: '/',
    })
  })

  it('uses the server-side API_BASE_URL to forward the request', async () => {
    vi.stubEnv('API_BASE_URL', 'https://backend.example.invalid')
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ status: 'ok' }),
    )
    vi.stubGlobal('fetch', fetcher)

    const response = await apiProxy.fetch(
      new Request('https://app.example/api/proxy?__api_path=health'),
    )

    expect(String(fetcher.mock.calls[0][0])).toBe(
      'https://backend.example.invalid/api/health',
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ status: 'ok' })
  })

  it('returns a safe error when API_BASE_URL is missing', async () => {
    vi.stubEnv('API_BASE_URL', '')
    const fetcher = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetcher)

    const response = await apiProxy.fetch(
      new Request('https://app.example/api/proxy?__api_path=health'),
    )

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({
      error: 'API proxy is not configured',
    })
    expect(fetcher).not.toHaveBeenCalled()
  })
})

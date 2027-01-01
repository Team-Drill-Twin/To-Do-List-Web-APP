import { forwardApiRequest } from '../src/services/apiProxy.js'

export default {
  async fetch(request: Request): Promise<Response> {
    const backendUrl = process.env.API_BASE_URL
    if (!backendUrl) {
      return Response.json(
        { error: 'API proxy is not configured' },
        { status: 503 },
      )
    }

    let backendOrigin: string
    try {
      const parsed = new URL(backendUrl)
      if (
        parsed.protocol !== 'https:'
        || parsed.username
        || parsed.password
        || parsed.pathname !== '/'
        || parsed.search
        || parsed.hash
      ) {
        return Response.json(
          { error: 'API proxy configuration must be an HTTPS origin' },
          { status: 500 },
        )
      }
      backendOrigin = parsed.origin
    } catch {
      return Response.json(
        { error: 'API proxy configuration is invalid' },
        { status: 500 },
      )
    }

    try {
      return await forwardApiRequest(request, backendOrigin)
    } catch (error) {
      console.error(
        'API proxy request failed:',
        error instanceof Error ? error.name : 'Unknown error',
      )
      return Response.json(
        { error: 'The API service is unavailable' },
        { status: 502 },
      )
    }
  },
}

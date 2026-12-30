const FORWARDED_REQUEST_HEADERS = [
  'accept',
  'authorization',
  'content-type',
  'cookie',
  'origin',
] as const

const FORWARDED_RESPONSE_HEADERS = [
  'cache-control',
  'content-disposition',
  'content-type',
  'location',
  'retry-after',
  'vary',
  'www-authenticate',
] as const

export async function forwardApiRequest(
  request: Request,
  backendOrigin: string,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  const incomingUrl = new URL(request.url)
  const route = incomingUrl.searchParams.get('__api_path')
  if (route === null || route.includes('\\')) {
    return Response.json({ error: 'Invalid API route' }, { status: 400 })
  }

  const segments = route.split('/').filter(Boolean)
  if (
    segments.length === 0
    || segments.some((segment) => segment === '.' || segment === '..')
  ) {
    return Response.json({ error: 'Invalid API route' }, { status: 400 })
  }

  incomingUrl.searchParams.delete('__api_path')
  const target = new URL(`/api/${segments.join('/')}`, backendOrigin)
  target.search = incomingUrl.searchParams.toString()

  const headers = new Headers()
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  const method = request.method.toUpperCase()
  const body =
    method === 'GET' || method === 'HEAD'
      ? undefined
      : await request.arrayBuffer()
  const upstream = await fetcher(target, {
    method,
    headers,
    body,
    redirect: 'manual',
    cache: 'no-store',
  })

  const responseHeaders = new Headers()
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name)
    if (value) responseHeaders.set(name, value)
  }
  responseHeaders.set('cache-control', 'private, no-store')
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append('set-cookie', cookie)
  }

  return new Response(
    method === 'HEAD' ? null : upstream.body,
    {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    },
  )
}

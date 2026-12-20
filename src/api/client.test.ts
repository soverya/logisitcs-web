import { http, HttpResponse } from 'msw'
import { expect, test, vi } from 'vitest'
import { server } from '../test/server.ts'
import { createApiClient } from './client.ts'

const TOKEN = 'test-token'

function client(token: string | null = TOKEN) {
  const onSessionRejected = vi.fn()
  return { api: createApiClient({ getToken: () => token, onSessionRejected }), onSessionRejected }
}

function envelope(status: number, code: string, details?: unknown) {
  return HttpResponse.json({ error: { code, message: 'raw API text', details } }, { status })
}

test('sends requests to the app origin with the bearer token and only set query values', async () => {
  let request: Request | undefined
  server.use(
    http.get('/api/v1/listings', (info) => {
      request = info.request
      return HttpResponse.json({ ok: true })
    }),
  )

  const { api } = client()
  const body = await api.get('/api/v1/listings', {
    query: { limit: 50, origin_country: 'PL', cursor: undefined },
  })

  expect(body).toEqual({ ok: true })
  const url = new URL(request!.url)
  expect(url.origin).toBe(window.location.origin)
  expect(url.search).toBe('?limit=50&origin_country=PL')
  expect(request!.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`)
})

test('refuses a path on another origin', async () => {
  const { api } = client()
  await expect(api.get('//example.com/api')).rejects.toThrow(/same-origin/)
  await expect(api.get('http://localhost:8000/health')).rejects.toThrow(/same-origin/)
})

test.each([
  ['POST', '/api/v1/auth/register'],
  ['POST', '/api/v1/auth/token'],
  ['GET', '/health'],
] as const)('sends no token on %s %s', async (method, path) => {
  let header: string | null = 'unset'
  server.use(
    http.all(path, ({ request }) => {
      header = request.headers.get('Authorization')
      return HttpResponse.json({})
    }),
  )
  const { api } = client()
  await (method === 'GET' ? api.get(path) : api.post(path, {}))
  expect(header).toBeNull()
})

test('sends a JSON body, keeping explicit nulls', async () => {
  let sent: unknown
  server.use(
    http.patch('/api/v1/listings/1', async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json({})
    }),
  )
  await client().api.patch('/api/v1/listings/1', { price_minor: null })
  expect(sent).toEqual({ price_minor: null })
})

test('returns undefined for an empty response', async () => {
  server.use(http.post('/api/v1/x', () => new HttpResponse(null, { status: 204 })))
  await expect(client().api.post('/api/v1/x')).resolves.toBeUndefined()
})

test('parses the error envelope', async () => {
  const details = [{ field: 'origin.country', message: 'Unknown country' }]
  server.use(http.post('/api/v1/listings', () => envelope(422, 'validation_error', details)))
  await expect(client().api.post('/api/v1/listings', {})).rejects.toMatchObject({
    name: 'ApiError',
    status: 422,
    code: 'validation_error',
    details,
  })
})

test.each([
  ['a network failure', () => HttpResponse.error()],
  ['an HTML error page', () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502 })],
  ['JSON without the envelope', () => HttpResponse.json({ detail: 'x' }, { status: 500 })],
  ['a success that is not JSON', () => new HttpResponse('<html>', { status: 200 })],
])('treats %s as a network error', async (_name, respond) => {
  server.use(http.get('/api/v1/me', respond))
  await expect(client().api.get('/api/v1/me')).rejects.toMatchObject({
    name: 'ApiError',
    status: 0,
    code: 'network',
  })
})

test('lets an aborted request stay an abort', async () => {
  server.use(http.get('/api/v1/me', () => HttpResponse.json({})))
  const signal = AbortSignal.abort()
  await expect(client().api.get('/api/v1/me', { signal })).rejects.toMatchObject({
    name: 'AbortError',
  })
})

test.each(['not_authenticated', 'invalid_token', 'token_expired'])(
  'reports the rejected token on 401 %s',
  async (code) => {
    server.use(http.get('/api/v1/me', () => envelope(401, code)))
    const { api, onSessionRejected } = client()
    await expect(api.get('/api/v1/me')).rejects.toMatchObject({ code })
    expect(onSessionRejected).toHaveBeenCalledExactlyOnceWith(TOKEN)
  },
)

test('wrong credentials do not end a session', async () => {
  server.use(http.post('/api/v1/auth/token', () => envelope(401, 'invalid_credentials')))
  const { api, onSessionRejected } = client()
  await expect(api.post('/api/v1/auth/token', {})).rejects.toMatchObject({
    code: 'invalid_credentials',
  })
  expect(onSessionRejected).not.toHaveBeenCalled()
})

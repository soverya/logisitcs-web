import { ApiError, isSessionError, type ErrorDetail } from './errors.ts'

const PUBLIC_PATHS = new Set(['/api/v1/auth/register', '/api/v1/auth/token', '/health'])

type QueryValue = string | number | undefined
type ReadOptions = {
  query?: Record<string, QueryValue>
  signal?: AbortSignal
  /** Use this token instead of the session's, for the request that starts a session. */
  token?: string
}

type ClientOptions = {
  getToken: () => string | null
  /** Called with the token the API rejected, which may no longer be the current one. */
  onSessionRejected: (token: string | null) => void
}

export type ApiClient = ReturnType<typeof createApiClient>

export function createApiClient({ getToken, onSessionRejected }: ClientOptions) {
  async function request<T>(
    method: string,
    path: string,
    { query, signal, token: givenToken, body }: ReadOptions & { body?: unknown } = {},
  ): Promise<T> {
    if (!/^\/(?!\/)/.test(path)) throw new Error(`API paths must be same-origin: ${path}`)

    const isPublic = PUBLIC_PATHS.has(path)
    const token = isPublic ? null : (givenToken ?? getToken())
    const headers = new Headers({ Accept: 'application/json' })
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (body !== undefined) headers.set('Content-Type', 'application/json')

    let response: Response
    let text: string
    try {
      response = await fetch(path + toQueryString(query), {
        method,
        headers,
        body: body === undefined ? null : JSON.stringify(body),
        signal: signal ?? null,
      })
      text = await response.text()
    } catch (cause) {
      if (signal?.aborted) throw cause
      throw networkError()
    }

    const json = parseJson(text)
    if (response.ok) {
      if (text !== '' && json === undefined) throw networkError()
      return json as T
    }

    const error = toApiError(response.status, json)
    if (!isPublic && isSessionError(error)) onSessionRejected(token)
    throw error
  }

  return {
    get: <T>(path: string, options?: ReadOptions) => request<T>('GET', path, options),
    post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
    patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, { body }),
  }
}

function toQueryString(query: Record<string, QueryValue> = {}): string {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) params.set(name, String(value))
  }
  return params.size > 0 ? `?${params}` : ''
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function networkError(): ApiError {
  return new ApiError({ status: 0, code: 'network', message: 'No usable response from the API' })
}

/** Reads `{ error: { code, message, details } }`; anything else did not come from the API. */
function toApiError(status: number, json: unknown): ApiError {
  const error = isRecord(json) ? json['error'] : undefined
  if (!isRecord(error) || typeof error['code'] !== 'string') return networkError()
  return new ApiError({
    status,
    code: error['code'],
    message: typeof error['message'] === 'string' ? error['message'] : error['code'],
    details: Array.isArray(error['details']) ? error['details'].filter(isErrorDetail) : [],
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isErrorDetail(value: unknown): value is ErrorDetail {
  return (
    isRecord(value) && typeof value['field'] === 'string' && typeof value['message'] === 'string'
  )
}

import type { ErrorDetail, ValidationErrorItem } from './types'

/**
 * Same-origin base path. The dev/preview server (and later nginx) proxies /api to the
 * backend and adds X-API-Key there. The browser never holds the key.
 */
export const API_BASE = '/api/v1'

/** What went wrong, independent of the exact HTTP status. */
export type ApiErrorKind =
  /** fetch() itself failed, or the proxy could not reach the backend. */
  | 'network'
  /** The request was cancelled (e.g. a query was superseded). */
  | 'aborted'
  /** The server answered with a non-2xx status. */
  | 'http'
  /** The server answered 2xx but the body was not the JSON we expected. */
  | 'parse'

export class ApiError extends Error {
  readonly status: number
  readonly detail: unknown
  readonly kind: ApiErrorKind

  constructor(status: number, detail: unknown, kind: ApiErrorKind = 'http') {
    super(formatDetail(detail))
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.kind = kind
  }

  /** True for 4xx answers: the request itself was wrong, so repeating it will not help. */
  get isClientError(): boolean {
    return this.kind === 'http' && this.status >= 400 && this.status < 500
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError
}

/* ---------------------------- detail parsing ---------------------------- */

function isValidationArray(d: unknown): d is ValidationErrorItem[] {
  return (
    Array.isArray(d) &&
    d.every(
      (e) => e !== null && typeof e === 'object' && Array.isArray((e as ValidationErrorItem).loc),
    )
  )
}

/** Turns a `detail` (string or FastAPI validation array) into one readable message. */
export function formatDetail(d: unknown): string {
  if (typeof d === 'string') return d.trim() || 'Request failed'
  if (isValidationArray(d)) {
    if (d.length === 0) return 'Request failed'
    return d
      .map((e) => {
        const field = e.loc.at(-1)
        return field !== undefined && field !== 'body' ? `${String(field)}: ${e.msg}` : e.msg
      })
      .join('; ')
  }
  return 'Request failed'
}

/**
 * Maps a 422 FastAPI validation array to form field names, using the last item of `loc`
 * (e.g. ["body", "features", "V5"] → "V5"). Errors without a usable field go under "_form".
 */
export function fieldErrorsFrom422(detail: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (!isValidationArray(detail)) {
    if (detail !== undefined) out._form = formatDetail(detail)
    return out
  }
  for (const e of detail) {
    const last = e.loc.at(-1)
    const key = typeof last === 'string' && last !== 'body' ? last : '_form'
    // Keep the first message per field.
    if (!(key in out)) out[key] = e.msg
  }
  return out
}

/** A message suitable for showing to a user, for any error thrown by this module. */
export function friendlyMessage(error: unknown): string {
  if (!isApiError(error)) {
    return error instanceof Error && error.message ? error.message : 'Something went wrong'
  }
  if (error.kind === 'network') return 'Backend is offline'
  if (error.kind === 'aborted') return 'The request was cancelled'
  if (error.kind === 'parse') return 'The server sent a response the app could not read'
  switch (error.status) {
    case 401:
      return 'The server rejected the API key. Check API_KEY in frontend/.env'
    case 503:
      return 'The model is not loaded on the server'
    case 500:
      return 'The server had an unexpected error'
    default:
      return error.message
  }
}

/* ------------------------------ request core ----------------------------- */

export type QueryValue = string | number | boolean | null | undefined

/** Builds a query string, skipping undefined, null and empty-string values. */
export function toQuery(params: object = {}): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params) as [string, QueryValue][]) {
    if (v === undefined || v === null || v === '') continue
    q.append(k, String(v))
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

function resolveUrl(path: string): string {
  const origin = globalThis.location?.origin ?? 'http://localhost'
  return new URL(`${API_BASE}${path}`, origin).toString()
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: BodyInit | null
  /** Non-2xx statuses whose JSON body should be returned instead of thrown (e.g. 503 on /health/ready). */
  acceptStatuses?: number[]
}

async function send(path: string, init: RequestOptions): Promise<Response> {
  const { acceptStatuses: _ignored, headers, ...rest } = init
  void _ignored
  const finalHeaders = new Headers(headers)
  if (!finalHeaders.has('Accept')) finalHeaders.set('Accept', 'application/json')
  if (rest.body != null && !finalHeaders.has('Content-Type')) {
    finalHeaders.set('Content-Type', 'application/json')
  }

  let res: Response
  try {
    res = await fetch(resolveUrl(path), { ...rest, headers: finalHeaders })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError')
      throw new ApiError(0, 'Request cancelled', 'aborted')
    throw new ApiError(0, 'Backend is offline', 'network')
  }

  // Our proxy marks "backend unreachable" explicitly; a gateway error means the same.
  if (
    res.headers.get('X-Proxy-Error') === 'backend-unreachable' ||
    res.status === 502 ||
    res.status === 504
  ) {
    throw new ApiError(res.status, 'Backend is offline', 'network')
  }
  return res
}

async function readErrorDetail(res: Response): Promise<ErrorDetail | string> {
  const text = await res.text().catch(() => '')
  if (!text) return res.statusText || `HTTP ${res.status}`
  try {
    const body: unknown = JSON.parse(text)
    if (body && typeof body === 'object' && 'detail' in body)
      return (body as { detail: ErrorDetail }).detail
    return text
  } catch {
    // Non-JSON error body (e.g. an HTML error page or plain text).
    return text.length > 300 ? `${text.slice(0, 300)}…` : text
  }
}

/** JSON request. Returns undefined for 204. Throws ApiError for anything else that is not OK. */
export async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
  const res = await send(path, init)
  if (res.status === 204) return undefined as T

  const accepted = res.ok || (init.acceptStatuses?.includes(res.status) ?? false)
  if (!accepted) throw new ApiError(res.status, await readErrorDetail(res))

  const text = await res.text()
  if (!text) return undefined as T
  try {
    return JSON.parse(text) as T
  } catch {
    throw new ApiError(res.status, 'The server sent a response the app could not read', 'parse')
  }
}

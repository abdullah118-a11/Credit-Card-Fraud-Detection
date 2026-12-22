// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl, server } from '../test/server'
import {
  ApiError,
  fieldErrorsFrom422,
  formatDetail,
  friendlyMessage,
  request,
  toQuery,
} from './client'

describe('formatDetail', () => {
  it('handles a string detail', () => {
    expect(formatDetail('Prediction 99 not found')).toBe('Prediction 99 not found')
  })

  it('handles a FastAPI validation array', () => {
    expect(
      formatDetail([
        { type: 'missing', loc: ['body', 'features', 'V5'], msg: 'Field required' },
        {
          type: 'greater_than_equal',
          loc: ['body', 'features', 'Amount'],
          msg: 'Input should be >= 0',
        },
      ]),
    ).toBe('V5: Field required; Amount: Input should be >= 0')
  })

  it('falls back for unknown shapes', () => {
    expect(formatDetail(undefined)).toBe('Request failed')
    expect(formatDetail(42)).toBe('Request failed')
    expect(formatDetail('   ')).toBe('Request failed')
  })
})

describe('fieldErrorsFrom422', () => {
  it('maps the last loc item to the form field', () => {
    expect(
      fieldErrorsFrom422([
        { loc: ['body', 'features', 'V5'], msg: 'Field required' },
        { loc: ['body', 'features', 'V5'], msg: 'second message is ignored' },
        { loc: ['body', 'transaction_ref'], msg: 'String should have at most 64 characters' },
        { loc: ['body'], msg: 'Extra inputs are not permitted' },
      ]),
    ).toEqual({
      V5: 'Field required',
      transaction_ref: 'String should have at most 64 characters',
      _form: 'Extra inputs are not permitted',
    })
  })

  it('puts non-array details under _form', () => {
    expect(fieldErrorsFrom422('Missing columns')).toEqual({ _form: 'Missing columns' })
  })
})

describe('toQuery', () => {
  it('skips empty values and stringifies the rest', () => {
    expect(
      toQuery({ page: 2, is_fraud: false, batch_id: '', min_probability: undefined, x: null }),
    ).toBe('?page=2&is_fraud=false')
    expect(toQuery({})).toBe('')
  })
})

describe('request', () => {
  it('returns JSON on success and sends no API key from the browser', async () => {
    let sawKey: string | null = 'unset'
    server.use(
      http.get(apiUrl('/health'), ({ request: req }) => {
        sawKey = req.headers.get('x-api-key')
        return HttpResponse.json({ status: 'ok', version: '1.0.0', environment: 'test' })
      }),
    )
    await expect(request('/health')).resolves.toEqual({
      status: 'ok',
      version: '1.0.0',
      environment: 'test',
    })
    expect(sawKey).toBeNull()
  })

  it('returns undefined for 204', async () => {
    server.use(http.delete(apiUrl('/predictions/1'), () => new HttpResponse(null, { status: 204 })))
    await expect(request('/predictions/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('throws ApiError with the string detail', async () => {
    server.use(
      http.get(apiUrl('/predictions/99'), () =>
        HttpResponse.json({ detail: 'Prediction 99 not found' }, { status: 404 }),
      ),
    )
    const err = await request('/predictions/99').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 404, kind: 'http', message: 'Prediction 99 not found' })
    expect((err as ApiError).isClientError).toBe(true)
  })

  it('handles non-JSON error bodies', async () => {
    server.use(
      http.get(
        apiUrl('/boom'),
        () => new HttpResponse('<html>Bad gateway thing</html>', { status: 500 }),
      ),
    )
    const err = (await request('/boom').catch((e: unknown) => e)) as ApiError
    expect(err.status).toBe(500)
    expect(err.detail).toBe('<html>Bad gateway thing</html>')
    expect(friendlyMessage(err)).toBe('The server had an unexpected error')
  })

  it('handles an empty error body', async () => {
    server.use(
      http.get(
        apiUrl('/empty'),
        () => new HttpResponse(null, { status: 500, statusText: 'Internal Server Error' }),
      ),
    )
    const err = (await request('/empty').catch((e: unknown) => e)) as ApiError
    expect(err.status).toBe(500)
    expect(err.message).toBe('Internal Server Error')
  })

  it('turns a fetch failure into a network error', async () => {
    server.use(http.get(apiUrl('/health'), () => HttpResponse.error()))
    const err = (await request('/health').catch((e: unknown) => e)) as ApiError
    expect(err).toMatchObject({ status: 0, kind: 'network' })
    expect(friendlyMessage(err)).toBe('Backend is offline')
  })

  it('treats the proxy "backend unreachable" answer as offline', async () => {
    server.use(
      http.get(apiUrl('/health'), () =>
        HttpResponse.json(
          { detail: 'Backend is offline' },
          { status: 502, headers: { 'X-Proxy-Error': 'backend-unreachable' } },
        ),
      ),
    )
    const err = (await request('/health').catch((e: unknown) => e)) as ApiError
    expect(err.kind).toBe('network')
    expect(friendlyMessage(err)).toBe('Backend is offline')
  })

  it('returns the body for an accepted non-2xx status', async () => {
    const body = { status: 'not_ready', database: 'ok', model_loaded: false }
    server.use(http.get(apiUrl('/health/ready'), () => HttpResponse.json(body, { status: 503 })))
    await expect(request('/health/ready', { acceptStatuses: [503] })).resolves.toEqual(body)
  })

  it('throws a parse error when a 2xx body is not JSON', async () => {
    server.use(http.get(apiUrl('/weird'), () => new HttpResponse('not json', { status: 200 })))
    const err = (await request('/weird').catch((e: unknown) => e)) as ApiError
    expect(err.kind).toBe('parse')
  })

  it('reports an aborted request as aborted', async () => {
    server.use(http.get(apiUrl('/slow'), () => new Promise<never>(() => {})))
    const ctrl = new AbortController()
    const p = request('/slow', { signal: ctrl.signal }).catch((e: unknown) => e)
    ctrl.abort()
    expect(((await p) as ApiError).kind).toBe('aborted')
  })
})

describe('friendlyMessage', () => {
  it('uses the agreed wording for key statuses', () => {
    expect(friendlyMessage(new ApiError(401, 'Invalid or missing API key'))).toBe(
      'The server rejected the API key. Check API_KEY in frontend/.env',
    )
    expect(friendlyMessage(new ApiError(503, 'Model is not loaded'))).toBe(
      'The model is not loaded on the server',
    )
    expect(
      friendlyMessage(
        new ApiError(422, [{ loc: ['body', 'features', 'V5'], msg: 'Field required' }]),
      ),
    ).toBe('V5: Field required')
    expect(friendlyMessage(new Error('plain'))).toBe('plain')
  })
})

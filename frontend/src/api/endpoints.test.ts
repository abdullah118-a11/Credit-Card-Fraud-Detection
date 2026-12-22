// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl, server } from '../test/server'
import { api } from './endpoints'
import { FEATURE_NAMES } from './types'

describe('FEATURE_NAMES', () => {
  it('has exactly 30 names in API order', () => {
    expect(FEATURE_NAMES).toHaveLength(30)
    expect(FEATURE_NAMES[0]).toBe('Time')
    expect(FEATURE_NAMES[1]).toBe('V1')
    expect(FEATURE_NAMES[28]).toBe('V28')
    expect(FEATURE_NAMES[29]).toBe('Amount')
    expect(Object.isFrozen(FEATURE_NAMES)).toBe(true)
  })
})

describe('endpoint functions', () => {
  it('predict posts JSON', async () => {
    let body: unknown
    let contentType: string | null = null
    server.use(
      http.post(apiUrl('/predictions'), async ({ request }) => {
        body = await request.json()
        contentType = request.headers.get('content-type')
        return HttpResponse.json({ id: 1 }, { status: 201 })
      }),
    )
    const features = Object.fromEntries(FEATURE_NAMES.map((n) => [n, 0])) as Record<
      (typeof FEATURE_NAMES)[number],
      number
    >
    await api.predict({ features, threshold: 0.5, transaction_ref: 'tx-1' })
    expect(contentType).toBe('application/json')
    expect(body).toEqual({ features, threshold: 0.5, transaction_ref: 'tx-1' })
  })

  it('listPredictions and stats pass filters as query parameters', async () => {
    const urls: string[] = []
    server.use(
      http.get(apiUrl('/predictions'), ({ request }) => {
        urls.push(request.url)
        return HttpResponse.json({ total: 0, page: 1, page_size: 25, items: [] })
      }),
      http.get(apiUrl('/predictions/stats'), ({ request }) => {
        urls.push(request.url)
        return HttpResponse.json({})
      }),
    )
    await api.listPredictions({
      page: 2,
      page_size: 25,
      is_fraud: true,
      has_feedback: false,
      min_probability: 0.7,
    })
    await api.stats({
      date_from: '2026-12-21T19:00:00.000000',
      date_to: '2026-12-22T18:59:59.999999',
    })
    const list = new URL(urls[0]!).searchParams
    expect(Object.fromEntries(list)).toEqual({
      page: '2',
      page_size: '25',
      is_fraud: 'true',
      has_feedback: 'false',
      min_probability: '0.7',
    })
    const stats = new URL(urls[1]!).searchParams
    expect(stats.get('date_from')).toBe('2026-12-21T19:00:00.000000')
    expect(stats.get('date_to')).toBe('2026-12-22T18:59:59.999999')
  })

  it('ready returns the 503 body instead of throwing', async () => {
    server.use(
      http.get(apiUrl('/health/ready'), () =>
        HttpResponse.json(
          { status: 'not_ready', database: 'ok', model_loaded: false },
          { status: 503 },
        ),
      ),
    )
    await expect(api.ready()).resolves.toEqual({
      status: 'not_ready',
      database: 'ok',
      model_loaded: false,
    })
  })

  it('submitFeedback uses PATCH', async () => {
    const methods: string[] = []
    server.use(
      http.patch(apiUrl('/predictions/7/feedback'), async ({ request }) => {
        methods.push(request.method)
        expect(await request.json()).toEqual({ actual_is_fraud: true, note: 'confirmed' })
        return HttpResponse.json({ id: 7 })
      }),
    )
    await api.submitFeedback(7, { actual_is_fraud: true, note: 'confirmed' })
    expect(methods).toEqual(['PATCH'])
  })
})

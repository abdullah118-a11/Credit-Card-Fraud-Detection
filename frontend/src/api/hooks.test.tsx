import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { apiUrl, server } from '../test/server'
import { ApiError } from './client'
import { usePredict, usePrediction, useReadiness, useSubmitFeedback } from './hooks'
import { createQueryClient, shouldRetryQuery } from './queryClient'
import { queryKeys } from './queryKeys'
import { FEATURE_NAMES, type PredictionDetail, type TransactionFeatures } from './types'

const features = Object.fromEntries(FEATURE_NAMES.map((n) => [n, 0])) as TransactionFeatures

const prediction = {
  id: 7,
  transaction_ref: 'tx-7',
  batch_id: null,
  source: 'single',
  fraud_probability: 0.944,
  threshold: 0.5,
  is_fraud: true,
  risk_level: 'high',
  model_version: '1.0.0',
  latency_ms: 8.7,
  actual_is_fraud: null,
  feedback_note: null,
  feedback_at: null,
  created_at: '2026-12-22T10:20:48.190425',
} as const

function setup(): { qc: QueryClient; wrapper: (p: { children: ReactNode }) => ReactNode } {
  const qc = createQueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  )
  return { qc, wrapper }
}

describe('shouldRetryQuery', () => {
  it('retries network and 5xx failures up to twice, never 4xx', () => {
    expect(shouldRetryQuery(0, new ApiError(0, 'x', 'network'))).toBe(true)
    expect(shouldRetryQuery(1, new ApiError(500, 'x'))).toBe(true)
    expect(shouldRetryQuery(2, new ApiError(500, 'x'))).toBe(false)
    expect(shouldRetryQuery(0, new ApiError(404, 'x'))).toBe(false)
    expect(shouldRetryQuery(0, new ApiError(0, 'x', 'aborted'))).toBe(false)
  })
})

describe('usePredict', () => {
  it('never retries a failed POST', async () => {
    let calls = 0
    server.use(
      http.post(apiUrl('/predictions'), () => {
        calls += 1
        return HttpResponse.json({ detail: 'Internal server error' }, { status: 500 })
      }),
    )
    const { wrapper } = setup()
    const { result } = renderHook(() => usePredict(), { wrapper })
    act(() => result.current.mutate({ features }))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(calls).toBe(1)
  })

  it('refreshes lists and stats after a new prediction', async () => {
    server.use(
      http.post(apiUrl('/predictions'), () => HttpResponse.json(prediction, { status: 201 })),
    )
    const { qc, wrapper } = setup()
    qc.setQueryData(queryKeys.predictions.list({ page: 1 }), {
      total: 0,
      page: 1,
      page_size: 50,
      items: [],
    })
    qc.setQueryData(queryKeys.predictions.statsFor({}), { total_predictions: 0 })
    qc.setQueryData(queryKeys.model.info(), { model_version: '1.0.0' })

    const { result } = renderHook(() => usePredict(), { wrapper })
    await act(() => result.current.mutateAsync({ features }))

    expect(qc.getQueryState(queryKeys.predictions.list({ page: 1 }))?.isInvalidated).toBe(true)
    expect(qc.getQueryState(queryKeys.predictions.statsFor({}))?.isInvalidated).toBe(true)
    expect(qc.getQueryState(queryKeys.model.info())?.isInvalidated).toBe(false)
  })
})

describe('useSubmitFeedback', () => {
  it('merges the review into the cached detail and keeps the inputs', async () => {
    const reviewed = {
      ...prediction,
      actual_is_fraud: true,
      feedback_note: 'confirmed',
      feedback_at: '2026-12-22T11:00:00',
    }
    server.use(
      http.patch(apiUrl('/predictions/7/feedback'), () => HttpResponse.json(reviewed)),
      http.get(apiUrl('/predictions/7'), () => HttpResponse.json({ ...reviewed, features })),
    )
    const { qc, wrapper } = setup()
    qc.setQueryData<PredictionDetail>(queryKeys.predictions.detail(7), { ...prediction, features })
    qc.setQueryData(queryKeys.predictions.statsFor({}), { with_feedback: 0 })

    const { result } = renderHook(() => useSubmitFeedback(), { wrapper })
    await act(() =>
      result.current.mutateAsync({ id: 7, body: { actual_is_fraud: true, note: 'confirmed' } }),
    )

    const cached = qc.getQueryData<PredictionDetail>(queryKeys.predictions.detail(7))
    expect(cached?.actual_is_fraud).toBe(true)
    expect(cached?.features).toEqual(features)
    expect(qc.getQueryState(queryKeys.predictions.statsFor({}))?.isInvalidated).toBe(true)
  })
})

describe('query hooks', () => {
  it('useReadiness resolves the 503 body', async () => {
    server.use(
      http.get(apiUrl('/health/ready'), () =>
        HttpResponse.json(
          { status: 'not_ready', database: 'ok', model_loaded: false },
          { status: 503 },
        ),
      ),
    )
    const { wrapper } = setup()
    const { result } = renderHook(() => useReadiness(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.model_loaded).toBe(false)
  })

  it('usePrediction never calls the API for an invalid id', () => {
    const { wrapper } = setup()
    // onUnhandledFrame: 'error' would fail the test if a request were made.
    const { result } = renderHook(() => usePrediction(Number.NaN), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
  })
})

import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { FEATURE_NAMES, type PredictionDetail, type TransactionFeatures } from '../api/types'
import { FRAUD_SAMPLE } from '../lib/samples'
import { mockReady, renderRoute } from '../test/render'
import { apiUrl, server } from '../test/server'

function detail(extra: Partial<PredictionDetail> = {}): PredictionDetail {
  return {
    id: 7,
    transaction_ref: 'tx-1001',
    batch_id: null,
    source: 'single',
    fraud_probability: 0.9446914196014404,
    threshold: 0.5,
    is_fraud: true,
    risk_level: 'high',
    model_version: '1.0.0',
    latency_ms: 8.056,
    actual_is_fraud: null,
    feedback_note: null,
    feedback_at: null,
    created_at: '2026-12-22T06:30:00.000000',
    features: { ...FRAUD_SAMPLE } as TransactionFeatures,
    ...extra,
  }
}

let patches: unknown[] = []

function mockDetail(start: PredictionDetail = detail()) {
  let current = start
  server.use(
    http.get(apiUrl('/predictions/:id'), ({ params }) =>
      String(params.id) === String(current.id)
        ? HttpResponse.json(current)
        : HttpResponse.json(
            { detail: `Prediction ${String(params.id)} not found` },
            { status: 404 },
          ),
    ),
    http.patch(apiUrl('/predictions/:id/feedback'), async ({ request }) => {
      const body = (await request.json()) as { actual_is_fraud: boolean }
      patches.push(body)
      current = {
        ...current,
        actual_is_fraud: body.actual_is_fraud,
        feedback_note: null,
        feedback_at: '2026-12-22T07:00:00.000000',
      }
      const { features: _features, ...prediction } = current
      void _features
      return HttpResponse.json(prediction)
    }),
  )
}

describe('Prediction detail page', () => {
  beforeEach(() => {
    patches = []
    mockReady()
  })

  it('shows the summary and all 30 input values', async () => {
    mockDetail()
    renderRoute('/history/7')
    expect(await screen.findByText('Reference: tx-1001')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Prediction #7')
    expect(
      screen.getByRole('img', { name: 'Fraud probability 94.5%, threshold 50%' }),
    ).toBeInTheDocument()
    const summary = screen.getByRole('heading', { name: 'Summary' }).closest('section')!
    expect(within(summary).getByText('Fraud')).toBeInTheDocument()
    expect(within(summary).getByText('High risk')).toBeInTheDocument()
    expect(within(summary).getByText('1.0.0')).toBeInTheDocument()
    expect(within(summary).getByText('50%')).toBeInTheDocument()

    const inputs = screen.getByRole('heading', { name: 'Input values' }).closest('section')!
    const terms = within(inputs)
      .getAllByRole('term')
      .map((t) => t.textContent)
    expect(terms).toEqual(['Time', 'Amount', ...FEATURE_NAMES.filter((f) => /^V/.test(f))])
    expect(within(inputs).getByText(String(FRAUD_SAMPLE.V1))).toBeInTheDocument()
    expect(within(inputs).getByText(String(FRAUD_SAMPLE.V28))).toBeInTheDocument()
    expect(screen.getByText('No answer saved yet.')).toBeInTheDocument()
  })

  it('saves feedback without a note and lets it be changed', async () => {
    mockDetail()
    renderRoute('/history/7')
    await userEvent.click(await screen.findByRole('button', { name: 'It was fraud' }))
    expect(await screen.findByText(/Saved: it was/)).toHaveTextContent(
      'Saved: it was fraud, so the prediction was correct.',
    )
    expect(patches).toEqual([{ actual_is_fraud: true }])
    expect(screen.getByRole('button', { name: 'It was fraud' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Clicking the saved answer again does nothing.
    await userEvent.click(screen.getByRole('button', { name: 'It was fraud' }))
    expect(patches).toHaveLength(1)

    await userEvent.click(screen.getByRole('button', { name: 'It was genuine' }))
    await screen.findByRole('button', { name: 'It was genuine', pressed: true })
    expect(screen.getByText(/Saved: it was/)).toHaveTextContent(
      'Saved: it was genuine, so the prediction was wrong.',
    )
    expect(patches).toEqual([{ actual_is_fraud: true }, { actual_is_fraud: false }])
    expect(screen.getByRole('button', { name: 'It was genuine' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('shows saved feedback that already exists', async () => {
    mockDetail(detail({ actual_is_fraud: false, feedback_at: '2026-12-22T07:00:00.000000' }))
    renderRoute('/history/7')
    expect(await screen.findByText(/Saved: it was/)).toHaveTextContent(
      'Saved: it was genuine, so the prediction was wrong.',
    )
  })

  it('shows a feedback error and does not retry', async () => {
    mockDetail()
    server.use(
      http.patch(apiUrl('/predictions/:id/feedback'), () => {
        patches.push('failed')
        return HttpResponse.json({ detail: 'boom' }, { status: 500 })
      }),
    )
    renderRoute('/history/7')
    await userEvent.click(await screen.findByRole('button', { name: 'It was genuine' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save your answer: The server had an unexpected error',
    )
    expect(patches).toHaveLength(1)
  })

  it('the back link keeps the earlier tab and page', async () => {
    mockDetail()
    renderRoute({ pathname: '/history/7', state: { backTo: '/history?tab=fraud&page=2' } })
    await screen.findByText('Reference: tx-1001')
    expect(screen.getByRole('link', { name: 'Back to history' })).toHaveAttribute(
      'href',
      '/history?tab=fraud&page=2',
    )
  })

  it('the back link goes to /history when opened directly', async () => {
    mockDetail()
    renderRoute('/history/7')
    await screen.findByText('Reference: tx-1001')
    expect(screen.getByRole('link', { name: 'Back to history' })).toHaveAttribute(
      'href',
      '/history',
    )
  })

  it('says clearly when the ID does not exist', async () => {
    mockDetail()
    renderRoute('/history/99')
    expect(await screen.findByText('There is no prediction #99')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Prediction not found')
  })

  it('rejects an invalid ID without calling the API', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/predictions/:id'), () => {
        calls++
        return HttpResponse.json({}, { status: 500 })
      }),
    )
    renderRoute('/history/abc')
    expect(await screen.findByText('“abc” is not a valid prediction ID')).toBeInTheDocument()
    expect(calls).toBe(0)
  })

  it('shows the offline state', async () => {
    server.use(http.get(apiUrl('/predictions/:id'), () => HttpResponse.error()))
    renderRoute('/history/7')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getByText('Backend is offline')).toBeInTheDocument()
  })
})

import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Prediction, StatsResponse } from '../api/types'
import { lastLocalDays } from '../lib/dashboard'
import { mockReady, renderRoute } from '../test/render'
import { apiUrl, server } from '../test/server'

const NOW = new Date(2026, 11, 22, 12, 0) // 22 Dec 2026, 12:00 local (UTC+5 in tests)

function stats(total: number, flagged = 0): StatsResponse {
  return {
    total_predictions: total,
    flagged_fraud: flagged,
    flagged_fraud_rate: total ? flagged / total : 0,
    average_fraud_probability: total ? 0.4 : null,
    total_amount_flagged: 0,
    with_feedback: 0,
    confusion: { true_positive: 0, false_positive: 0, true_negative: 0, false_negative: 0 },
    precision: null,
    recall: null,
    accuracy: null,
  }
}

function pred(id: number, p: number, extra: Partial<Prediction> = {}): Prediction {
  return {
    id,
    transaction_ref: null,
    batch_id: null,
    source: 'single',
    fraud_probability: p,
    threshold: 0.5,
    is_fraud: p >= 0.5,
    risk_level: p >= 0.7 ? 'high' : p >= 0.3 ? 'medium' : 'low',
    model_version: '1.0.0',
    latency_ms: 8.7,
    actual_is_fraud: null,
    feedback_note: null,
    feedback_at: null,
    created_at: '2026-12-22T06:30:00.000000', // 11:30 local
    ...extra,
  }
}

/** Per-day counts, oldest → newest (16 → 22 Dec). Busiest: 21 Dec (index 5). */
const DAILY = [0, 1, 0, 2, 0, 6, 3]

function mockFullDashboard() {
  const days = lastLocalDays(7, NOW)
  server.use(
    http.get(apiUrl('/predictions/stats'), ({ request }) => {
      const from = new URL(request.url).searchParams.get('date_from')
      if (!from) return HttpResponse.json(stats(12, 5))
      const i = days.findIndex((d) => d.range.date_from === from)
      return HttpResponse.json(stats(DAILY[i] ?? 0))
    }),
    http.get(apiUrl('/predictions'), ({ request }) => {
      const q = new URL(request.url).searchParams
      const size = q.get('page_size')
      if (q.get('is_fraud') === 'true') {
        return HttpResponse.json({
          total: 5,
          page: 1,
          page_size: 4,
          items: [
            pred(12, 0.944, { transaction_ref: 'tx-1001' }),
            pred(9, 0.71),
            pred(7, 0.62),
            pred(3, 0.55),
          ],
        })
      }
      if (size === '5') {
        return HttpResponse.json({
          total: 12,
          page: 1,
          page_size: 5,
          items: [pred(12, 0.944), pred(11, 0.12), pred(10, 0.35), pred(9, 0.71), pred(8, 0.05)],
        })
      }
      const min = q.get('min_probability')
      const total = min === '0.7' ? 4 : min === '0.3' ? 7 : 12
      return HttpResponse.json({ total, page: 1, page_size: 1, items: [] })
    }),
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  mockReady()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('DashboardPage', () => {
  it('shows the header with a New check button', async () => {
    mockFullDashboard()
    renderRoute('/dashboard')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Fraud Detection Dashboard' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New check' })).toHaveAttribute('href', '/check')
    await screen.findByText('41.7%')
  })

  it('shows the totals from /predictions/stats', async () => {
    mockFullDashboard()
    renderRoute('/dashboard')
    const total = (await screen.findByText('Total checked')).closest('section')!
    expect(await within(total).findByText('12')).toBeInTheDocument()
    const flagged = screen.getByText('Flagged as fraud').closest('section')!
    expect(within(flagged).getByText('5')).toBeInTheDocument()
    const rate = screen.getByText('Fraud rate').closest('section')!
    expect(within(rate).getByText('41.7%')).toBeInTheDocument()
  })

  it('charts one stats call per local day and highlights the busiest', async () => {
    mockFullDashboard()
    renderRoute('/dashboard')
    const table = await screen.findByRole('table', { name: /Transactions checked per day/ })
    const rows = within(table).getAllByRole('row').slice(1)
    // Labels use the runtime locale, so build the expectation the same way.
    const days = lastLocalDays(7, NOW)
    expect(days.map((d) => d.day)).toEqual([
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
    ])
    expect(rows.map((r) => r.textContent)).toEqual(
      days.map((d, i) => `${d.fullLabel}${i === 5 ? ' (highest)' : ''}${DAILY[i]}`),
    )
    expect(screen.getByText(/checked in the last 7 days/).textContent).toBe(
      '12 checked in the last 7 days',
    )
  })

  it('lists the 4 newest fraud predictions, using the reference when there is one', async () => {
    mockFullDashboard()
    renderRoute('/dashboard')
    const card = (await screen.findByRole('heading', { name: 'Recent fraud' })).closest('section')!
    const items = await within(card).findAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(within(items[0]!).getByRole('link', { name: 'tx-1001' })).toHaveAttribute(
      'href',
      '/history/12',
    )
    expect(items[0]).toHaveTextContent('94.4% fraud probability')
    expect(within(items[1]!).getByRole('link', { name: '#9' })).toBeInTheDocument()
  })

  it('shows the 5 latest checks and opens a row on click', async () => {
    mockFullDashboard()
    const user = userEvent.setup()
    const { router } = renderRoute('/dashboard')
    const card = (await screen.findByRole('heading', { name: 'Latest checks' })).closest('section')!
    const rows = (await within(card).findAllByRole('row')).slice(1)
    expect(rows).toHaveLength(5)
    expect(rows[0]).toHaveTextContent('#12')
    expect(rows[0]).toHaveTextContent('94.4%')
    expect(rows[0]).toHaveTextContent('High risk')
    expect(rows[0]).toHaveTextContent('Fraud')
    expect(rows[1]).toHaveTextContent('Low risk')
    expect(rows[1]).toHaveTextContent('Genuine')
    await user.click(within(rows[2]!).getByText('35.0%'))
    expect(router.state.location.pathname).toBe('/history/10')
  })

  it('derives risk levels from three list totals', async () => {
    mockFullDashboard()
    renderRoute('/dashboard')
    const card = (await screen.findByRole('heading', { name: 'Risk levels' })).closest('section')!
    const items = await within(card).findAllByRole('listitem')
    // total 12, >= 0.3: 7, >= 0.7: 4 → low 5, medium 3, high 4
    expect(items.map((i) => i.textContent)).toEqual([
      'Low5 · 41.7%',
      'Medium3 · 25.0%',
      'High4 · 33.3%',
    ])
  })

  it('shows the empty state when nothing has been checked', async () => {
    server.use(
      http.get(apiUrl('/predictions/stats'), () => HttpResponse.json(stats(0))),
      http.get(apiUrl('/predictions'), () =>
        HttpResponse.json({ total: 0, page: 1, page_size: 1, items: [] }),
      ),
    )
    renderRoute('/dashboard')
    expect(await screen.findByText('No transactions checked yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Check a transaction' })).toHaveAttribute(
      'href',
      '/check',
    )
    expect(screen.queryByText('Total checked')).not.toBeInTheDocument()
  })

  it('shows an offline state and no numbers when the backend is down', async () => {
    // Every dashboard request fails, as when the backend is down.
    server.use(
      http.get(apiUrl('/predictions/stats'), () => HttpResponse.error()),
      http.get(apiUrl('/predictions'), () => HttpResponse.error()),
    )
    renderRoute('/dashboard')
    // Cards may briefly show their own error first; wait for the page-level state.
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getAllByText('Backend is offline')).toHaveLength(1)
    expect(screen.queryByText('Total checked')).not.toBeInTheDocument()
  })

  it('shows skeletons while loading', () => {
    mockFullDashboard()
    renderRoute('/dashboard')
    expect(screen.getByText('Total checked').closest('section')).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })
})

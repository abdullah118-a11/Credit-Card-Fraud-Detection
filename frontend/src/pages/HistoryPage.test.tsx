import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Prediction } from '../api/types'
import { mockReady, renderRoute } from '../test/render'
import { apiUrl, server } from '../test/server'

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
    created_at: '2026-12-22T06:30:00.000000',
    ...extra,
  }
}

/** 45 records, newest (#45) first. Odd ids are fraud. */
const ALL = Array.from({ length: 45 }, (_, i) => {
  const id = 45 - i
  return pred(id, id % 2 ? 0.9 : 0.1, id === 45 ? { transaction_ref: 'tx-1001' } : {})
})

let requests: URLSearchParams[] = []

function mockList(rows: Prediction[] = ALL) {
  server.use(
    http.get(apiUrl('/predictions'), ({ request }) => {
      const q = new URL(request.url).searchParams
      requests.push(q)
      const fraud = q.get('is_fraud')
      const filtered = fraud === null ? rows : rows.filter((r) => r.is_fraud === (fraud === 'true'))
      const page = Number(q.get('page') ?? 1)
      const size = Number(q.get('page_size') ?? 50)
      return HttpResponse.json({
        total: filtered.length,
        page,
        page_size: size,
        items: filtered.slice((page - 1) * size, page * size),
      })
    }),
  )
}

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

describe('History page', () => {
  beforeEach(() => {
    requests = []
    mockReady()
  })

  it('shows 20 rows with the total and asks for page 1 of all records', async () => {
    mockList()
    renderRoute('/history')
    expect(await screen.findByRole('link', { name: '#45' })).toBeInTheDocument()
    expect(rows()).toHaveLength(20)
    expect(screen.getByText('tx-1001')).toBeInTheDocument()
    expect(screen.getByText('1–20').closest('p')).toHaveTextContent('1–20 of 45')
    expect(screen.getByText(/^Page/).closest('span')).toHaveTextContent('Page 1 of 3')
    expect(requests[0]?.get('page')).toBe('1')
    expect(requests[0]?.get('page_size')).toBe('20')
    expect(requests[0]?.has('is_fraud')).toBe(false)
    // Risk and decision are separate badges.
    const first = rows()[0]!
    expect(within(first).getByText('High risk')).toBeInTheDocument()
    expect(within(first).getByText('Fraud')).toBeInTheDocument()
    expect(within(first).getByText('90.0%')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
  })

  it('pages with Next and Previous and keeps the page in the URL', async () => {
    mockList()
    const { router } = renderRoute('/history')
    await screen.findByRole('link', { name: '#45' })
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(router.state.location.search).toBe('?page=2')
    expect(await screen.findByRole('link', { name: '#25' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByRole('link', { name: '#5' })).toBeInTheDocument()
    expect(rows()).toHaveLength(5)
    expect(screen.getByText('41–45').closest('p')).toHaveTextContent('41–45 of 45')
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(router.state.location.search).toBe('?page=2')
  })

  it('restores tab and page from the URL', async () => {
    mockList()
    renderRoute('/history?tab=fraud&page=2')
    // 23 fraud rows (odd ids); page 2 starts at the 21st: #5.
    expect(await screen.findByRole('link', { name: '#5' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Fraud' })).toHaveAttribute('aria-current', 'page')
    expect(requests.at(-1)?.get('is_fraud')).toBe('true')
    expect(requests.at(-1)?.get('page')).toBe('2')
  })

  it('changing the tab returns to page 1', async () => {
    mockList()
    const { router } = renderRoute('/history?page=2')
    await screen.findByRole('link', { name: '#25' })
    await userEvent.click(screen.getByRole('link', { name: 'Genuine' }))
    expect(router.state.location.search).toBe('?tab=genuine')
    expect(await screen.findByRole('link', { name: '#44' })).toBeInTheDocument()
    expect(requests.at(-1)?.get('is_fraud')).toBe('false')
    expect(requests.at(-1)?.get('page')).toBe('1')
    expect(screen.getAllByText('Genuine').length).toBeGreaterThan(1)
  })

  it('opens the detail page from a row and passes the way back', async () => {
    mockList()
    server.use(
      http.get(apiUrl('/predictions/:id'), () =>
        HttpResponse.json({ detail: 'not needed' }, { status: 404 }),
      ),
    )
    const { router } = renderRoute('/history?tab=fraud&page=2')
    const link = await screen.findByRole('link', { name: '#5' })
    await userEvent.click(link.closest('tr')!.querySelector('td:last-child')!)
    expect(router.state.location.pathname).toBe('/history/5')
    expect(router.state.location.state).toEqual({ backTo: '/history?tab=fraud&page=2' })
  })

  it('shows an empty state with a link to check a transaction', async () => {
    mockList([])
    renderRoute('/history')
    expect(await screen.findByText('No transactions checked yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Check a transaction' })).toHaveAttribute(
      'href',
      '/check',
    )
  })

  it('shows a tab-specific empty state', async () => {
    mockList([pred(1, 0.1)])
    renderRoute('/history?tab=fraud')
    expect(await screen.findByText('No transactions marked as fraud')).toBeInTheDocument()
  })

  it('handles a page past the end', async () => {
    mockList()
    renderRoute('/history?page=9')
    expect(await screen.findByText('There is no page 9')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to page 1' })).toHaveAttribute('href', '/history')
  })

  it('shows the offline state with no rows', async () => {
    server.use(http.get(apiUrl('/predictions'), () => HttpResponse.error()))
    renderRoute('/history')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getByText('Backend is offline')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})

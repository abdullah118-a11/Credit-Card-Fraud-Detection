import type { PredictionListParams } from '../api/types'

export const HISTORY_PAGE_SIZE = 20

export type HistoryTab = 'all' | 'fraud' | 'genuine'

export const HISTORY_TABS: { id: HistoryTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'fraud', label: 'Fraud' },
  { id: 'genuine', label: 'Genuine' },
]

export interface HistoryView {
  tab: HistoryTab
  page: number
}

/** Reads ?tab=…&page=… from the URL. Anything unknown falls back to All, page 1. */
export function parseHistorySearch(search: URLSearchParams): HistoryView {
  const rawTab = search.get('tab')
  const tab: HistoryTab = rawTab === 'fraud' || rawTab === 'genuine' ? rawTab : 'all'
  const rawPage = search.get('page') ?? ''
  const page = /^\d+$/.test(rawPage) && Number(rawPage) >= 1 ? Number(rawPage) : 1
  return { tab, page }
}

/** URL search string for a view, leaving out the defaults (e.g. "?tab=fraud&page=2" or ""). */
export function historySearch({ tab, page }: HistoryView): string {
  const q = new URLSearchParams()
  if (tab !== 'all') q.set('tab', tab)
  if (page > 1) q.set('page', String(page))
  const s = q.toString()
  return s ? `?${s}` : ''
}

/** The /predictions query for a view. */
export function historyListParams({ tab, page }: HistoryView): PredictionListParams {
  return {
    page,
    page_size: HISTORY_PAGE_SIZE,
    ...(tab === 'all' ? {} : { is_fraud: tab === 'fraud' }),
  }
}

/** Number of pages for a total (at least 1). */
export function pageCount(total: number, pageSize = HISTORY_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** "21–40" for page 2 of 20-row pages; clamped to the total. */
export function pageRange(page: number, itemsOnPage: number, pageSize = HISTORY_PAGE_SIZE) {
  const first = (page - 1) * pageSize + 1
  return { first, last: first + itemsOnPage - 1 }
}

/** Router state the detail page uses for its back link. */
export interface HistoryBackState {
  backTo: string
}

/** The back link target from router state, only if it points into /history. */
export function backLinkFrom(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'backTo' in state &&
    typeof state.backTo === 'string' &&
    /^\/history(\?|$)/.test(state.backTo)
  ) {
    return state.backTo
  }
  return '/history'
}

/** A route id must be a positive whole number. */
export function parsePredictionId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null
  const n = Number(raw)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}

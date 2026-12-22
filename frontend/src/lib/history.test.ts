import { describe, expect, it } from 'vitest'
import {
  backLinkFrom,
  historyListParams,
  historySearch,
  pageCount,
  pageRange,
  parseHistorySearch,
  parsePredictionId,
} from './history'

const parse = (s: string) => parseHistorySearch(new URLSearchParams(s))

describe('history URL state', () => {
  it('reads tab and page', () => {
    expect(parse('tab=fraud&page=3')).toEqual({ tab: 'fraud', page: 3 })
    expect(parse('tab=genuine')).toEqual({ tab: 'genuine', page: 1 })
  })

  it('falls back to All, page 1 for unknown values', () => {
    expect(parse('')).toEqual({ tab: 'all', page: 1 })
    expect(parse('tab=weird&page=0')).toEqual({ tab: 'all', page: 1 })
    expect(parse('page=-2')).toEqual({ tab: 'all', page: 1 })
    expect(parse('page=1.5')).toEqual({ tab: 'all', page: 1 })
    expect(parse('page=abc')).toEqual({ tab: 'all', page: 1 })
  })

  it('writes only non-default values', () => {
    expect(historySearch({ tab: 'all', page: 1 })).toBe('')
    expect(historySearch({ tab: 'fraud', page: 1 })).toBe('?tab=fraud')
    expect(historySearch({ tab: 'all', page: 2 })).toBe('?page=2')
    expect(historySearch({ tab: 'genuine', page: 4 })).toBe('?tab=genuine&page=4')
  })
})

describe('historyListParams', () => {
  it('maps tabs to is_fraud with 20 rows per page', () => {
    expect(historyListParams({ tab: 'all', page: 2 })).toEqual({ page: 2, page_size: 20 })
    expect(historyListParams({ tab: 'fraud', page: 1 })).toEqual({
      page: 1,
      page_size: 20,
      is_fraud: true,
    })
    expect(historyListParams({ tab: 'genuine', page: 1 })).toEqual({
      page: 1,
      page_size: 20,
      is_fraud: false,
    })
  })
})

describe('paging', () => {
  it('counts pages', () => {
    expect(pageCount(0)).toBe(1)
    expect(pageCount(20)).toBe(1)
    expect(pageCount(21)).toBe(2)
  })

  it('gives the row range', () => {
    expect(pageRange(1, 20)).toEqual({ first: 1, last: 20 })
    expect(pageRange(3, 5)).toEqual({ first: 41, last: 45 })
  })
})

describe('backLinkFrom', () => {
  it('keeps a history URL from router state', () => {
    expect(backLinkFrom({ backTo: '/history?tab=fraud&page=2' })).toBe('/history?tab=fraud&page=2')
    expect(backLinkFrom({ backTo: '/history' })).toBe('/history')
  })

  it('ignores anything else', () => {
    expect(backLinkFrom(null)).toBe('/history')
    expect(backLinkFrom({ backTo: 'https://example.com' })).toBe('/history')
    expect(backLinkFrom({ backTo: '/historyX' })).toBe('/history')
    expect(backLinkFrom({ backTo: 5 })).toBe('/history')
  })
})

describe('parsePredictionId', () => {
  it('accepts positive whole numbers only', () => {
    expect(parsePredictionId('12')).toBe(12)
    expect(parsePredictionId('0')).toBeNull()
    expect(parsePredictionId('-1')).toBeNull()
    expect(parsePredictionId('1.5')).toBeNull()
    expect(parsePredictionId('abc')).toBeNull()
    expect(parsePredictionId(undefined)).toBeNull()
    expect(parsePredictionId('99999999999999999999')).toBeNull()
  })
})

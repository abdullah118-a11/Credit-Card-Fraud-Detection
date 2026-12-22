import { describe, expect, it } from 'vitest'
import { busiestIndex, lastLocalDays, riskCounts } from './dashboard'

// Tests run with TZ=Asia/Karachi (UTC+5).
describe('lastLocalDays', () => {
  it('returns 7 local days, oldest first, ending today, with inclusive UTC ranges', () => {
    const now = new Date(2026, 11, 22, 1, 30) // 22 Dec 01:30 local
    const days = lastLocalDays(7, now, 'en-GB')
    expect(days.map((d) => d.day)).toEqual([
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
    ])
    expect(days[6]).toMatchObject({
      label: 'Tue',
      fullLabel: 'Tuesday 22 December',
      range: { date_from: '2026-12-21T19:00:00.000000', date_to: '2026-12-22T18:59:59.999999' },
    })
  })

  it('crosses month and year boundaries', () => {
    const days = lastLocalDays(3, new Date(2027, 0, 1, 12))
    expect(days.map((d) => d.day)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01'])
  })
})

describe('busiestIndex', () => {
  it('picks the largest value', () => {
    expect(busiestIndex([1, 5, 2, 0])).toBe(1)
  })

  it('prefers the most recent day on a tie', () => {
    expect(busiestIndex([3, 1, 3, 0])).toBe(2)
  })

  it('highlights nothing when every day is zero', () => {
    expect(busiestIndex([0, 0, 0])).toBeNull()
    expect(busiestIndex([])).toBeNull()
  })
})

describe('riskCounts', () => {
  it('derives low, medium and high from three totals', () => {
    // 10 total, 6 with p >= 0.3, 2 with p >= 0.7
    expect(riskCounts(10, 6, 2)).toEqual({ low: 4, medium: 4, high: 2 })
  })

  it('handles an empty database', () => {
    expect(riskCounts(0, 0, 0)).toEqual({ low: 0, medium: 0, high: 0 })
  })

  it('never returns negative counts if records arrive between requests', () => {
    expect(riskCounts(5, 6, 7)).toEqual({ low: 0, medium: 0, high: 7 })
  })
})

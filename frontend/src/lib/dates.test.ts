import { describe, expect, it } from 'vitest'
import {
  formatApiDateTime,
  localDayEndUtc,
  localDayStartUtc,
  parseApiDate,
  parseLocalDay,
  toApiDateTime,
  toLocalDay,
} from './dates'

// vite.config.ts runs tests with TZ=Asia/Karachi (UTC+5, no DST).
describe('test environment', () => {
  it('runs in a non-UTC zone so conversions are really exercised', () => {
    expect(new Date(2026, 11, 22).getTimezoneOffset()).toBe(-300)
  })
})

describe('parseApiDate', () => {
  it('reads a suffix-less API datetime as UTC', () => {
    const d = parseApiDate('2026-12-22T10:20:48.190425')
    expect(d?.toISOString()).toBe('2026-12-22T10:20:48.190Z')
  })

  it('shows the UTC instant in local time (UTC+5)', () => {
    const d = parseApiDate('2026-12-22T22:30:00')!
    expect(d.getHours()).toBe(3) // 22:30 UTC = 03:30 next day in Karachi
    expect(d.getDate()).toBe(23)
  })

  it('does not add a second zone when one is already present', () => {
    expect(parseApiDate('2026-12-22T10:00:00Z')?.toISOString()).toBe('2026-12-22T10:00:00.000Z')
    expect(parseApiDate('2026-12-22T10:00:00+05:00')?.toISOString()).toBe(
      '2026-12-22T05:00:00.000Z',
    )
  })

  it('returns null for missing or invalid values', () => {
    expect(parseApiDate(null)).toBeNull()
    expect(parseApiDate(undefined)).toBeNull()
    expect(parseApiDate('')).toBeNull()
    expect(parseApiDate('not a date')).toBeNull()
  })
})

describe('toApiDateTime', () => {
  it('produces UTC ISO without "Z" and with 6 fractional digits', () => {
    expect(toApiDateTime(new Date(Date.UTC(2026, 11, 22, 0, 0, 0, 0)))).toBe(
      '2026-12-22T00:00:00.000000',
    )
    expect(toApiDateTime(new Date(Date.UTC(2026, 11, 22, 1, 2, 3, 45)), 678)).toBe(
      '2026-12-22T01:02:03.045678',
    )
  })

  it('rejects invalid dates', () => {
    expect(() => toApiDateTime(new Date('x'))).toThrow(RangeError)
  })
})

describe('local day helpers', () => {
  it('parses YYYY-MM-DD as a local day', () => {
    const d = parseLocalDay('2026-12-22')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 22, 0])
    expect(toLocalDay(d)).toBe('2026-12-22')
  })

  it('rejects malformed or impossible days', () => {
    expect(() => parseLocalDay('22/12/2026')).toThrow(RangeError)
    expect(() => parseLocalDay('2026-02-30')).toThrow(RangeError)
  })

  it('local midnight in UTC+5 is 19:00 UTC the previous day', () => {
    expect(localDayStartUtc('2026-12-22')).toBe('2026-12-21T19:00:00.000000')
  })

  it('the inclusive end of a local day is 23:59:59.999999 local', () => {
    expect(localDayEndUtc('2026-12-22')).toBe('2026-12-22T18:59:59.999999')
  })

  it('accepts a Date and does not mutate it', () => {
    const d = new Date(2026, 11, 22, 15, 30)
    const before = d.getTime()
    expect(localDayStartUtc(d)).toBe('2026-12-21T19:00:00.000000')
    expect(d.getTime()).toBe(before)
  })
})

describe('formatApiDateTime', () => {
  it('formats in local time and shows a dash for missing values', () => {
    expect(
      formatApiDateTime(
        '2026-12-22T10:20:48.190425',
        { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
        'en-GB',
      ),
    ).toBe('15:20')
    expect(formatApiDateTime(null)).toBe('—')
  })
})

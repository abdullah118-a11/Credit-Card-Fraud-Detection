import { describe, expect, it } from 'vitest'
import { DASH, formatAmount, formatCount, formatLatency, formatProbability } from './format'

describe('formatProbability', () => {
  it('shows a percentage with exactly 1 decimal', () => {
    expect(formatProbability(0.944)).toBe('94.4%')
    expect(formatProbability(0.62)).toBe('62.0%')
    expect(formatProbability(0)).toBe('0.0%')
    expect(formatProbability(1)).toBe('100.0%')
    expect(formatProbability(0.11666)).toBe('11.7%')
    expect(formatProbability(0.00049)).toBe('0.0%')
  })

  it('never shows "-0.0%"', () => {
    expect(formatProbability(-0.00001)).toBe('0.0%')
  })

  it('shows a dash for null, undefined and NaN', () => {
    expect(formatProbability(null)).toBe(DASH)
    expect(formatProbability(undefined)).toBe(DASH)
    expect(formatProbability(Number.NaN)).toBe(DASH)
  })
})

describe('formatAmount', () => {
  it('uses 2 decimals and no currency symbol', () => {
    expect(formatAmount(2530.4, 'en-US')).toBe('2,530.40')
    expect(formatAmount(0, 'en-US')).toBe('0.00')
    expect(formatAmount(149.62, 'en-US')).toBe('149.62')
    expect(formatAmount(1234567.891, 'en-US')).toBe('1,234,567.89')
  })

  it('contains no currency sign in any common locale', () => {
    for (const locale of ['en-US', 'en-GB', 'de-DE', 'ur-PK']) {
      expect(formatAmount(10, locale)).not.toMatch(/[$€£₨]|Rs|PKR|USD/)
    }
  })

  it('shows a dash for missing values', () => {
    expect(formatAmount(null)).toBe(DASH)
  })
})

describe('formatCount and formatLatency', () => {
  it('formats counts and model time', () => {
    expect(formatCount(12000, 'en-US')).toBe('12,000')
    expect(formatLatency(8.7)).toBe('8.7 ms')
    expect(formatLatency(42.4)).toBe('42 ms')
    expect(formatLatency(null)).toBe(DASH)
  })
})

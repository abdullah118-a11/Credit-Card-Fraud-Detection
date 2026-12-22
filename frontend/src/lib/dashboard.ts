import { localDayEndUtc, localDayStartUtc, toLocalDay } from './dates'

export interface DaySlot {
  /** Local calendar day, "YYYY-MM-DD". */
  day: string
  /** Short label, e.g. "Mon". */
  label: string
  /** Long label, e.g. "Monday 21 December". */
  fullLabel: string
  /** Inclusive UTC filters for /predictions/stats. */
  range: { date_from: string; date_to: string }
}

/** The last `n` local days, oldest first, ending with today. */
export function lastLocalDays(n: number, now: Date = new Date(), locale?: string): DaySlot[] {
  const short = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  const long = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const out: DaySlot[] = []
  for (let i = n - 1; i >= 0; i--) {
    // Calendar arithmetic in local time (safe across DST changes).
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    out.push({
      day: toLocalDay(d),
      label: short.format(d),
      fullLabel: long.format(d),
      range: { date_from: localDayStartUtc(d), date_to: localDayEndUtc(d) },
    })
  }
  return out
}

/** Index of the largest value; on a tie, the most recent. null when every value is 0. */
export function busiestIndex(values: number[]): number | null {
  let best: number | null = null
  values.forEach((v, i) => {
    if (v > 0 && (best === null || v >= (values[best] ?? 0))) best = i
  })
  return best
}

export interface RiskCounts {
  low: number
  medium: number
  high: number
}

/**
 * Risk bands from list totals (API: low < 0.3 <= medium < 0.7 <= high).
 * high = total with min_probability 0.7
 * medium = total with min_probability 0.3 − high
 * low = overall total − total with min_probability 0.3
 * Clamped at 0 in case records arrive between the three requests.
 */
export function riskCounts(overall: number, atLeast03: number, atLeast07: number): RiskCounts {
  return {
    high: Math.max(atLeast07, 0),
    medium: Math.max(atLeast03 - atLeast07, 0),
    low: Math.max(overall - atLeast03, 0),
  }
}

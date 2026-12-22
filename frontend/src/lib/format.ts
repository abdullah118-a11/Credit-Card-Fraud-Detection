/** Placeholder for values the API returned as null (e.g. precision before any feedback). */
export const DASH = '—'

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** 0.944 → "94.4%". Always 1 decimal. null/NaN → "—". */
export function formatProbability(p: number | null | undefined): string {
  if (!isNum(p)) return DASH
  // Avoid "-0.0%" for tiny negative rounding noise.
  const pct = Math.round(p * 1000) / 10
  return `${(Object.is(pct, -0) ? 0 : pct).toFixed(1)}%`
}

/** Same rule as probability, for rates such as flagged_fraud_rate, precision and recall. */
export const formatRate = formatProbability

/**
 * Formats an amount WITHOUT a currency symbol, because the API does not state a currency.
 * 2530.4 → "2,530.40" (grouping depends on locale).
 */
export function formatAmount(n: number | null | undefined, locale?: string): string {
  if (!isNum(n)) return DASH
  return new Intl.NumberFormat(locale, {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
}

/** Whole-number counts with grouping: 12000 → "12,000". */
export function formatCount(n: number | null | undefined, locale?: string): string {
  if (!isNum(n)) return DASH
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n)
}

/** Model time in ms: 8.7 → "8.7 ms". */
export function formatLatency(ms: number | null | undefined): string {
  if (!isNum(ms)) return DASH
  return `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`
}

/** Threshold as a percentage with up to 1 decimal: 0.5 → "50%", 0.555 → "55.5%". */
export function formatThreshold(t: number | null | undefined, locale?: string): string {
  if (!isNum(t)) return DASH
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(t)
}

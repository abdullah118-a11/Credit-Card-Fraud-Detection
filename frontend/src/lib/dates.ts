/**
 * Date helpers for the API's date convention.
 *
 * - The API returns UTC datetimes WITHOUT a timezone suffix, e.g. "2026-12-22T10:20:48.190425".
 *   They must be read as UTC: new Date(value + "Z").
 * - Date filters are sent as UTC ISO strings WITHOUT "Z", e.g. "2026-12-22T00:00:00.000000".
 * - date_to is inclusive, so a local day ends at 23:59:59.999999.
 */

const HAS_ZONE = /(Z|[+-]\d{2}:?\d{2})$/i

/** Parses an API datetime as UTC. Returns null for null/undefined/unparseable input. */
export function parseApiDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const trimmed = value.trim()
  // JS Date only keeps milliseconds; trim extra fractional digits so every engine parses it.
  const normalised = trimmed.replace(/(\.\d{3})\d+/, '$1')
  const d = new Date(HAS_ZONE.test(normalised) ? normalised : `${normalised}Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

const pad = (n: number, len = 2) => String(n).padStart(len, '0')

/**
 * Formats an instant as a UTC ISO string without "Z", with 6 fractional digits:
 * "2026-12-21T19:00:00.000000". `extraMicros` (0–999) fills digits 4–6.
 */
export function toApiDateTime(date: Date, extraMicros = 0): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid date')
  const iso = date.toISOString() // YYYY-MM-DDTHH:mm:ss.sssZ
  return `${iso.slice(0, 23)}${pad(Math.min(Math.max(Math.trunc(extraMicros), 0), 999), 3)}`
}

/** Parses "YYYY-MM-DD" as a LOCAL calendar day (not UTC). */
export function parseLocalDay(day: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!m) throw new RangeError(`Expected YYYY-MM-DD, got "${day}"`)
  const [, y, mo, d] = m
  const date = new Date(Number(y), Number(mo) - 1, Number(d))
  if (
    date.getFullYear() !== Number(y) ||
    date.getMonth() !== Number(mo) - 1 ||
    date.getDate() !== Number(d)
  ) {
    throw new RangeError(`Not a real date: "${day}"`)
  }
  return date
}

/** Local calendar day of a Date as "YYYY-MM-DD". */
export function toLocalDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** UTC filter string for the very start of a local day (00:00:00.000000 local time). */
export function localDayStartUtc(day: string | Date): string {
  const d = typeof day === 'string' ? parseLocalDay(day) : new Date(day)
  d.setHours(0, 0, 0, 0)
  return toApiDateTime(d)
}

/** UTC filter string for the very end of a local day (23:59:59.999999 local time). */
export function localDayEndUtc(day: string | Date): string {
  const d = typeof day === 'string' ? parseLocalDay(day) : new Date(day)
  d.setHours(23, 59, 59, 999)
  return toApiDateTime(d, 999)
}

/** Shows an API datetime in the user's local time. Returns "—" for missing values. */
export function formatApiDateTime(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
  locale?: string,
): string {
  const d = parseApiDate(value)
  return d ? new Intl.DateTimeFormat(locale, options).format(d) : '—'
}

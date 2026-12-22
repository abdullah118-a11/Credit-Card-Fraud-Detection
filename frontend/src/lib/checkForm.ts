import { z } from 'zod'
import { FEATURE_NAMES, type FeatureName, type TransactionFeatures } from '../api/types'

export const REQUIRED_MESSAGE = 'Required'
export const FILL_ALL_MESSAGE = 'Fill all required fields'

/** V1 … V28, in order. */
export const V_FEATURES: FeatureName[] = FEATURE_NAMES.filter((n) => n !== 'Time' && n !== 'Amount')

/** The order fields appear on screen: Time, Amount, then V1 … V28. */
export const DISPLAY_ORDER: FeatureName[] = ['Time', 'Amount', ...V_FEATURES]

const NON_NEGATIVE = new Set<FeatureName>(['Time', 'Amount'])

/** Plain decimal or scientific notation. Rejects "", "abc", "1,5", "0x10", "Infinity". */
const NUMBER_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i

function numberField(name: FeatureName) {
  // Kept as a string so an empty field is "missing", never 0.
  return z.string().superRefine((raw, ctx) => {
    const v = raw.trim()
    if (v === '') {
      ctx.addIssue({ code: 'custom', message: REQUIRED_MESSAGE })
      return
    }
    if (!NUMBER_RE.test(v) || !Number.isFinite(Number(v))) {
      ctx.addIssue({ code: 'custom', message: 'Enter a number' })
      return
    }
    if (NON_NEGATIVE.has(name) && Number(v) < 0) {
      ctx.addIssue({ code: 'custom', message: 'Cannot be negative' })
    }
  })
}

export const checkFormSchema = z.object({
  features: z.object(
    Object.fromEntries(FEATURE_NAMES.map((n) => [n, numberField(n)])) as Record<
      FeatureName,
      ReturnType<typeof numberField>
    >,
  ),
  threshold: z.number().min(0).max(1),
})

export type CheckFormValues = z.infer<typeof checkFormSchema>

export const DEFAULT_THRESHOLD = 0.5

export function emptyFeatureValues(): Record<FeatureName, string> {
  return Object.fromEntries(FEATURE_NAMES.map((n) => [n, ''])) as Record<FeatureName, string>
}

export function featuresToFormValues(f: TransactionFeatures): Record<FeatureName, string> {
  return Object.fromEntries(FEATURE_NAMES.map((n) => [n, String(f[n])])) as Record<
    FeatureName,
    string
  >
}

/** Converts validated form strings into the 30 numbers the API expects. */
export function formValuesToFeatures(values: Record<FeatureName, string>): TransactionFeatures {
  return Object.fromEntries(
    FEATURE_NAMES.map((n) => [n, Number(values[n].trim())]),
  ) as TransactionFeatures
}

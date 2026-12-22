import { describe, expect, it } from 'vitest'
import { FEATURE_NAMES } from '../api/types'
import {
  checkFormSchema,
  DISPLAY_ORDER,
  emptyFeatureValues,
  featuresToFormValues,
  formValuesToFeatures,
  REQUIRED_MESSAGE,
} from './checkForm'
import { FRAUD_SAMPLE, GENUINE_SAMPLE } from './samples'

const valid = () => ({ features: featuresToFormValues(GENUINE_SAMPLE), threshold: 0.5 })

function errorFor(values: unknown, field: string) {
  const r = checkFormSchema.safeParse(values)
  if (r.success) return undefined
  return r.error.issues.find((i) => i.path.join('.') === field)?.message
}

describe('samples', () => {
  it('have exactly the 30 API features', () => {
    expect(Object.keys(GENUINE_SAMPLE)).toEqual([...FEATURE_NAMES])
    expect(Object.keys(FRAUD_SAMPLE)).toEqual([...FEATURE_NAMES])
  })
})

describe('DISPLAY_ORDER', () => {
  it('shows Time and Amount first, then V1..V28', () => {
    expect(DISPLAY_ORDER.slice(0, 3)).toEqual(['Time', 'Amount', 'V1'])
    expect(DISPLAY_ORDER).toHaveLength(30)
  })
})

describe('checkFormSchema', () => {
  it('accepts both samples', () => {
    expect(checkFormSchema.safeParse(valid()).success).toBe(true)
    expect(
      checkFormSchema.safeParse({ features: featuresToFormValues(FRAUD_SAMPLE), threshold: 0.5 })
        .success,
    ).toBe(true)
  })

  it('treats an empty field as missing, never as 0', () => {
    const v = valid()
    v.features.V5 = '   '
    expect(errorFor(v, 'features.V5')).toBe(REQUIRED_MESSAGE)
    expect(
      checkFormSchema.safeParse({ features: emptyFeatureValues(), threshold: 0.5 }).success,
    ).toBe(false)
  })

  it('rejects text and odd number formats', () => {
    for (const bad of ['abc', '1,5', '0x10', 'Infinity', '1e999', '--1']) {
      const v = valid()
      v.features.V3 = bad
      expect(errorFor(v, 'features.V3'), bad).toBe('Enter a number')
    }
  })

  it('accepts negative V values and scientific notation', () => {
    const v = valid()
    v.features.V1 = '-30.5'
    v.features.V2 = '1e-3'
    v.features.V4 = '.5'
    expect(checkFormSchema.safeParse(v).success).toBe(true)
  })

  it('rejects negative Time and Amount', () => {
    const v = valid()
    v.features.Time = '-1'
    v.features.Amount = '-0.01'
    expect(errorFor(v, 'features.Time')).toBe('Cannot be negative')
    expect(errorFor(v, 'features.Amount')).toBe('Cannot be negative')
  })

  it('keeps the threshold within 0..1', () => {
    expect(checkFormSchema.safeParse({ ...valid(), threshold: 1.2 }).success).toBe(false)
    expect(checkFormSchema.safeParse({ ...valid(), threshold: 0 }).success).toBe(true)
  })
})

describe('conversion', () => {
  it('round-trips the samples exactly', () => {
    expect(formValuesToFeatures(featuresToFormValues(FRAUD_SAMPLE))).toEqual(FRAUD_SAMPLE)
    expect(formValuesToFeatures(featuresToFormValues(GENUINE_SAMPLE))).toEqual(GENUINE_SAMPLE)
  })
})

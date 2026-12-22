import { describe, expect, it } from 'vitest'
import { explainDecision } from './explain'
import { formatThreshold } from './format'

describe('formatThreshold', () => {
  it('shows up to 1 decimal', () => {
    expect(formatThreshold(0.5, 'en-US')).toBe('50%')
    expect(formatThreshold(0.555, 'en-US')).toBe('55.5%')
    expect(formatThreshold(0, 'en-US')).toBe('0%')
    expect(formatThreshold(null)).toBe('—')
  })
})

describe('explainDecision', () => {
  it('explains a fraud decision above the threshold', () => {
    expect(
      explainDecision({ fraud_probability: 0.944, threshold: 0.5, is_fraud: true }, 'en-US'),
    ).toBe('The probability is 94.4%, which is above the 50% threshold, so it is marked as fraud.')
  })

  it('explains a probability exactly at the threshold', () => {
    expect(
      explainDecision({ fraud_probability: 0.5, threshold: 0.5, is_fraud: true }, 'en-US'),
    ).toBe(
      'The probability is 50.0%, which is equal to the 50% threshold, so it is marked as fraud.',
    )
  })

  it('explains a genuine decision', () => {
    expect(
      explainDecision({ fraud_probability: 0.62, threshold: 0.7, is_fraud: false }, 'en-US'),
    ).toBe(
      'The probability is 62.0%, which is below the 70% threshold, so it is marked as genuine.',
    )
  })
})

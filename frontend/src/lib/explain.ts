import type { Prediction } from '../api/types'
import { formatProbability, formatThreshold } from './format'

/**
 * One plain sentence explaining a decision. The decision itself comes from the API
 * (is_fraud); this only describes how the probability relates to the threshold.
 */
export function explainDecision(
  p: Pick<Prediction, 'fraud_probability' | 'threshold' | 'is_fraud'>,
  locale?: string,
): string {
  const prob = formatProbability(p.fraud_probability)
  const th = formatThreshold(p.threshold, locale)
  if (p.is_fraud) {
    const relation = p.fraud_probability > p.threshold ? 'above' : 'equal to'
    return `The probability is ${prob}, which is ${relation} the ${th} threshold, so it is marked as fraud.`
  }
  return `The probability is ${prob}, which is below the ${th} threshold, so it is marked as genuine.`
}

/** Text for the home page. Names are written exactly as in the SRS. */
import type { Prediction } from '../api/types'

export const PROJECT_TITLE = 'Intelligent Credit Card Fraud Detection System'

export const PROJECT_SENTENCE =
  'A final year project in which a neural network estimates how likely a card transaction is to be fraud, with a website to check transactions and review the results.'

/**
 * The "Example result" preview: the documented response for the fraud sample
 * (docs/API_DOCUMENTATION.md, section 4.5). It is not a live result.
 */
export const EXAMPLE_RESULT: Pick<
  Prediction,
  'fraud_probability' | 'threshold' | 'is_fraud' | 'risk_level' | 'latency_ms'
> = {
  fraud_probability: 0.944,
  threshold: 0.5,
  is_fraud: true,
  risk_level: 'high',
  latency_ms: 8.7,
}

export const HOW_IT_WORKS = [
  {
    title: 'Enter transaction',
    text: 'Type the 30 values (Time, Amount and V1 to V28) or load one of the two samples from the dataset.',
  },
  {
    title: 'Prepare data',
    text: 'The backend checks the values and scales them with the same StandardScaler used in training.',
  },
  {
    title: 'Neural network score',
    text: 'The model returns a fraud probability from 0 to 1. At or above the threshold, the transaction is marked as fraud.',
  },
  {
    title: 'View result',
    text: 'See the probability, the decision and the risk level. Every result is saved in the history.',
  },
] as const

export const FEATURES = [
  {
    title: 'Fraud check',
    text: 'Score one transaction, choose the threshold and read a plain explanation of the result.',
    to: '/check',
    link: 'Check a transaction',
  },
  {
    title: 'Dashboard',
    text: 'Totals, the last 7 days, recent fraud and risk levels, refreshed every 30 seconds.',
    to: '/dashboard',
    link: 'See the dashboard',
  },
  {
    title: 'History',
    text: 'Every saved prediction with its 30 inputs, and a place to record whether it was correct.',
    to: '/history',
    link: 'Browse the history',
  },
] as const

export const ABOUT = {
  author: 'Muhammad Abdullah',
  supervisor: 'Sir Ali Samad',
  session: '2023 - 2027',
} as const

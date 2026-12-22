/**
 * Types for the Fraud Detection API.
 * Source of truth: docs/API_DOCUMENTATION.md (repository root), section 3.
 */

export type FeatureName =
  | 'Time'
  | 'V1'
  | 'V2'
  | 'V3'
  | 'V4'
  | 'V5'
  | 'V6'
  | 'V7'
  | 'V8'
  | 'V9'
  | 'V10'
  | 'V11'
  | 'V12'
  | 'V13'
  | 'V14'
  | 'V15'
  | 'V16'
  | 'V17'
  | 'V18'
  | 'V19'
  | 'V20'
  | 'V21'
  | 'V22'
  | 'V23'
  | 'V24'
  | 'V25'
  | 'V26'
  | 'V27'
  | 'V28'
  | 'Amount'

/** Exactly these 30 keys, in this order: Time, V1 … V28, Amount. */
export const FEATURE_NAMES: readonly FeatureName[] = Object.freeze([
  'Time',
  ...Array.from({ length: 28 }, (_, i) => `V${i + 1}` as FeatureName),
  'Amount',
])

export type TransactionFeatures = Record<FeatureName, number>

/** low < 0.3 <= medium < 0.7 <= high. Based on probability only, never on the threshold. */
export type RiskLevel = 'low' | 'medium' | 'high'
export type PredictionSource = 'single' | 'batch' | 'csv'

export interface PredictionRequest {
  features: TransactionFeatures
  /** Your own id, max 64 chars. */
  transaction_ref?: string | null
  /** 0..1, overrides the server default (0.5). */
  threshold?: number | null
}

export interface FeedbackRequest {
  actual_is_fraud: boolean
  /** Max 2000 chars. */
  note?: string | null
}

export interface Prediction {
  id: number
  transaction_ref: string | null
  /** UUID, set for batch / csv. */
  batch_id: string | null
  source: PredictionSource
  /** 0..1 */
  fraud_probability: number
  /** Threshold used for this decision. */
  threshold: number
  /** fraud_probability >= threshold */
  is_fraud: boolean
  /** Based on probability only, not threshold. */
  risk_level: RiskLevel
  model_version: string
  /** Model time per transaction. */
  latency_ms: number
  /** Analyst feedback (null = none yet). */
  actual_is_fraud: boolean | null
  feedback_note: string | null
  /** UTC datetime without suffix. Parse with parseApiDate. */
  feedback_at: string | null
  /** UTC datetime without suffix. Parse with parseApiDate. */
  created_at: string
}

export interface PredictionDetail extends Prediction {
  features: TransactionFeatures
}

export interface PaginatedPredictions {
  /** Total matching rows (for page count). */
  total: number
  page: number
  /** Actual size used (max 200). */
  page_size: number
  items: Prediction[]
}

export interface ConfusionCounts {
  true_positive: number
  false_positive: number
  true_negative: number
  false_negative: number
}

export interface StatsResponse {
  total_predictions: number
  flagged_fraud: number
  /** 0..1 */
  flagged_fraud_rate: number
  average_fraud_probability: number | null
  total_amount_flagged: number
  with_feedback: number
  confusion: ConfusionCounts
  /** null until there is enough feedback. */
  precision: number | null
  recall: number | null
  accuracy: number | null
}

export interface ModelInfo {
  model_version: string
  framework: string
  input_features: FeatureName[]
  /** 30 */
  n_features: number
  /** 0.5 */
  default_threshold: number
  architecture: Record<string, unknown>[]
  trained_metrics: { pr_auc?: number; roc_auc?: number; source?: string }
  notes: string[]
}

export interface Readiness {
  status: 'ready' | 'not_ready'
  database: 'ok' | 'unavailable'
  model_loaded: boolean
}

/* ---------- Request parameter shapes (API sections 4.7 – 4.10) ---------- */

/** GET /predictions query parameters. Dates are UTC ISO strings without "Z". */
export interface PredictionListParams {
  page?: number
  /** Default 50, silently capped at 200. */
  page_size?: number
  is_fraud?: boolean
  min_probability?: number
  batch_id?: string
  /** Exact match only. */
  transaction_ref?: string
  /** false = items still awaiting review. */
  has_feedback?: boolean
  date_from?: string
  date_to?: string
}

/** GET /predictions/stats query parameters. */
export interface StatsParams {
  date_from?: string
  date_to?: string
}

/* ---------- Error detail shapes (API section 5) ---------- */

export interface ValidationErrorItem {
  type?: string
  loc: (string | number)[]
  msg: string
  input?: unknown
}

export type ErrorDetail = string | ValidationErrorItem[] | Record<string, unknown>

import { request, toQuery } from './client'
import type {
  FeedbackRequest,
  ModelInfo,
  PaginatedPredictions,
  Prediction,
  PredictionDetail,
  PredictionListParams,
  PredictionRequest,
  Readiness,
  StatsParams,
  StatsResponse,
} from './types'

type Signal = { signal?: AbortSignal }

/**
 * The backend endpoints this website uses (API_DOCUMENTATION.md section 4). Batch, CSV
 * upload, export, delete and model reload exist in the backend but are out of scope here.
 * POST functions are never retried by this layer: every POST saves new records.
 */
export const api = {
  /** GET /health/ready — 200 ready, 503 not ready; both bodies are returned. */
  ready: ({ signal }: Signal = {}) =>
    request<Readiness>('/health/ready', { signal, acceptStatuses: [503] }),

  /** GET /model/info */
  modelInfo: ({ signal }: Signal = {}) => request<ModelInfo>('/model/info', { signal }),

  /** POST /predictions — score and save one transaction. */
  predict: (body: PredictionRequest) =>
    request<Prediction>('/predictions', { method: 'POST', body: JSON.stringify(body) }),

  /** GET /predictions — newest first. */
  listPredictions: (params: PredictionListParams = {}, { signal }: Signal = {}) =>
    request<PaginatedPredictions>(`/predictions${toQuery(params)}`, { signal }),

  /** GET /predictions/stats */
  stats: (params: StatsParams = {}, { signal }: Signal = {}) =>
    request<StatsResponse>(`/predictions/stats${toQuery(params)}`, { signal }),

  /** GET /predictions/{id} — includes the 30 inputs. */
  getPrediction: (id: number, { signal }: Signal = {}) =>
    request<PredictionDetail>(`/predictions/${encodeURIComponent(id)}`, { signal }),

  /** PATCH /predictions/{id}/feedback — overwrites any earlier review. */
  submitFeedback: (id: number, body: FeedbackRequest) =>
    request<Prediction>(`/predictions/${encodeURIComponent(id)}/feedback`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
} as const

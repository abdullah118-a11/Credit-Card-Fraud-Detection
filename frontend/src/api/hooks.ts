import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query'
import type { ApiError } from './client'
import { api } from './endpoints'
import { queryKeys } from './queryKeys'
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

type QueryOpts<T> = Omit<UseQueryOptions<T, ApiError>, 'queryKey' | 'queryFn'>

/* --------------------------------- queries -------------------------------- */

/** /health/ready. A 503 still resolves with its body (status "not_ready"). */
export function useReadiness(options: QueryOpts<Readiness> = {}) {
  return useQuery<Readiness, ApiError>({
    queryKey: queryKeys.health.ready(),
    queryFn: ({ signal }) => api.ready({ signal }),
    ...options,
  })
}

export function useModelInfo(options: QueryOpts<ModelInfo> = {}) {
  return useQuery<ModelInfo, ApiError>({
    queryKey: queryKeys.model.info(),
    queryFn: ({ signal }) => api.modelInfo({ signal }),
    staleTime: 5 * 60_000,
    ...options,
  })
}

/** Paginated history. Keeps the previous page visible while the next one loads. */
export function usePredictions(
  params: PredictionListParams = {},
  options: QueryOpts<PaginatedPredictions> = {},
) {
  return useQuery<PaginatedPredictions, ApiError>({
    queryKey: queryKeys.predictions.list(params),
    queryFn: ({ signal }) => api.listPredictions(params, { signal }),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useStats(params: StatsParams = {}, options: QueryOpts<StatsResponse> = {}) {
  return useQuery<StatsResponse, ApiError>({
    queryKey: queryKeys.predictions.statsFor(params),
    queryFn: ({ signal }) => api.stats(params, { signal }),
    ...options,
  })
}

/** One /predictions/stats call per period (e.g. one per day), run in parallel. */
export function useStatsForPeriods(
  periods: StatsParams[],
  options: Pick<QueryOpts<StatsResponse>, 'refetchInterval' | 'staleTime'> = {},
) {
  return useQueries({
    queries: periods.map((params) => ({
      queryKey: queryKeys.predictions.statsFor(params),
      queryFn: ({ signal }: { signal: AbortSignal }) => api.stats(params, { signal }),
      ...options,
    })),
  })
}

export function usePrediction(
  id: number | undefined,
  {
    enabled = true,
    ...options
  }: Omit<QueryOpts<PredictionDetail>, 'enabled'> & { enabled?: boolean } = {},
) {
  const valid = id !== undefined && Number.isInteger(id) && id > 0
  return useQuery<PredictionDetail, ApiError>({
    ...options,
    queryKey: queryKeys.predictions.detail(valid ? id : -1),
    queryFn: ({ signal }) => api.getPrediction(id as number, { signal }),
    // An invalid id never reaches the API; the page shows its own not-found state.
    enabled: valid && enabled,
  })
}

/* ------------------------------ cache updates ----------------------------- */

/** New records change every list and every stats period. */
export function invalidateAfterNewPredictions(qc: QueryClient) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: queryKeys.predictions.lists() }),
    qc.invalidateQueries({ queryKey: queryKeys.predictions.stats() }),
  ])
}

/* -------------------------------- mutations ------------------------------- */
// retry: false is set on each mutation explicitly, in addition to the client default.

export function usePredict() {
  const qc = useQueryClient()
  return useMutation<Prediction, ApiError, PredictionRequest>({
    mutationFn: (body) => api.predict(body),
    retry: false,
    onSuccess: () => invalidateAfterNewPredictions(qc),
  })
}

export function useSubmitFeedback() {
  const qc = useQueryClient()
  return useMutation<Prediction, ApiError, { id: number; body: FeedbackRequest }>({
    mutationFn: ({ id, body }) => api.submitFeedback(id, body),
    retry: false,
    onSuccess: (updated) => {
      // Merge the updated fields into the cached detail (which also holds the 30 inputs).
      qc.setQueryData<PredictionDetail>(queryKeys.predictions.detail(updated.id), (old) =>
        old ? { ...old, ...updated } : old,
      )
      return Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.predictions.detail(updated.id) }),
        qc.invalidateQueries({ queryKey: queryKeys.predictions.lists() }),
        // Feedback changes precision, recall, accuracy and the confusion counts.
        qc.invalidateQueries({ queryKey: queryKeys.predictions.stats() }),
      ])
    },
  })
}

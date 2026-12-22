import type { PredictionListParams, StatsParams } from './types'

/**
 * Query key hierarchy. Invalidating a prefix refreshes everything below it:
 *   ['predictions']                 → lists, stats and details
 *   ['predictions', 'list']         → every list, any params
 *   ['predictions', 'stats']        → every stats call, any period
 *   ['predictions', 'detail', id]   → one prediction
 */
export const queryKeys = {
  health: {
    all: ['health'] as const,
    ready: () => ['health', 'ready'] as const,
  },
  model: {
    all: ['model'] as const,
    info: () => ['model', 'info'] as const,
  },
  predictions: {
    all: ['predictions'] as const,
    lists: () => ['predictions', 'list'] as const,
    list: (params: PredictionListParams = {}) => ['predictions', 'list', params] as const,
    stats: () => ['predictions', 'stats'] as const,
    statsFor: (params: StatsParams = {}) => ['predictions', 'stats', params] as const,
    details: () => ['predictions', 'detail'] as const,
    detail: (id: number) => ['predictions', 'detail', id] as const,
  },
} as const

import { QueryClient } from '@tanstack/react-query'
import { isApiError } from './client'

/** GET queries may retry twice on network/5xx failures, never on 4xx (the request itself is wrong). */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && (error.isClientError || error.kind === 'aborted')) return false
  return failureCount < 2
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetryQuery,
        staleTime: 10_000,
        refetchOnWindowFocus: true,
      },
      mutations: {
        // Never retry: every POST saves new records, and a repeated PATCH/DELETE is not wanted either.
        retry: false,
      },
    },
  })
}

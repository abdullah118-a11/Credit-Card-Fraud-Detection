import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, type InitialEntry } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from '../api/queryClient'
import { routes } from '../routes'
import { apiUrl, server } from './server'

/** Renders the real app routes at `path`. Query retries are off so error states show at once. */
export function renderRoute(path: InitialEntry) {
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({
    ...queryClient.getDefaultOptions(),
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { router, queryClient }
}

/** The top bar polls /health/ready on every page. */
export function mockReady() {
  server.use(
    http.get(apiUrl('/health/ready'), () =>
      HttpResponse.json({ status: 'ready', database: 'ok', model_loaded: true }),
    ),
  )
}

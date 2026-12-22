import { setupServer } from 'msw/node'

/**
 * MSW server for tests only. Never imported by app code, so it is never in the running app.
 * Tests add their own handlers with server.use(...).
 */
export const server = setupServer()

/** Matches any origin, so tests work in both the node and jsdom environments. */
export const apiUrl = (path: string) => `*/api/v1${path}`

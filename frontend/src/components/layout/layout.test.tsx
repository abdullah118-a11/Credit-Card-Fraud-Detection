import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { createQueryClient } from '../../api/queryClient'
import { routes } from '../../routes'
import { apiUrl, server } from '../../test/server'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

const ready = () =>
  server.use(
    http.get(apiUrl('/health/ready'), () =>
      HttpResponse.json({ status: 'ready', database: 'ok', model_loaded: true }),
    ),
  )

describe('layout and navigation', () => {
  it('shows the five navigation items and marks the active one', async () => {
    ready()
    // /check makes no API calls on load (the dashboard has its own tests).
    renderAt('/check')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual([
      'Home',
      'Dashboard',
      'Check',
      'History',
      'Docs',
    ])
    expect(within(nav).getByRole('link', { name: 'Check' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Check a transaction' }),
    ).toBeInTheDocument()
    await screen.findByText('Online')
  })

  it('keeps History active on a prediction detail page', async () => {
    ready()
    server.use(
      http.get(apiUrl('/predictions/:id'), () =>
        HttpResponse.json({ detail: 'Prediction 12 not found' }, { status: 404 }),
      ),
    )
    renderAt('/history/12')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'History' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(await screen.findByText('There is no prediction #12')).toBeInTheDocument()
    await screen.findByText('Online')
  })

  it.each([
    ['/', 'Intelligent Credit Card Fraud Detection System'],
    ['/check', 'Check a transaction'],
    ['/history', 'History'],
    ['/docs', 'Documentation'],
  ])('renders %s with its title', async (path, title) => {
    ready()
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    await screen.findByText('Online')
  })

  it('shows a 404 page for unknown paths, with a link home', async () => {
    ready()
    const router = renderAt('/performance')
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Go to Home' }))
    expect(router.state.location.pathname).toBe('/')
    await screen.findByText('Online')
  })
})

describe('backend status', () => {
  it('shows Offline when the readiness check reports not ready (503)', async () => {
    server.use(
      http.get(apiUrl('/health/ready'), () =>
        HttpResponse.json(
          { status: 'not_ready', database: 'ok', model_loaded: false },
          { status: 503 },
        ),
      ),
    )
    renderAt('/')
    expect(await screen.findByText('Offline')).toBeInTheDocument()
  })

  it('shows Offline when the backend cannot be reached', async () => {
    server.use(http.get(apiUrl('/health/ready'), () => HttpResponse.error()))
    renderAt('/')
    expect(await screen.findByText('Offline')).toBeInTheDocument()
  })

  it('shows Checking before the first answer', async () => {
    ready()
    renderAt('/')
    expect(screen.getByText('Checking')).toBeInTheDocument()
    await screen.findByText('Online')
  })
})

describe('small-screen menu', () => {
  it('opens, navigates and closes', async () => {
    ready()
    const user = userEvent.setup()
    const router = renderAt('/')
    const button = screen.getByRole('button', { name: 'Menu' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument()

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('navigation', { name: 'Main menu' })
    await user.click(within(menu).getByRole('link', { name: 'Check' }))

    expect(router.state.location.pathname).toBe('/check')
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument()
    await screen.findByText('Online')
  })

  it('closes with Escape', async () => {
    ready()
    const user = userEvent.setup()
    renderAt('/')
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument()
    await screen.findByText('Online')
  })
})

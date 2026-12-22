import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ModelInfo } from '../api/types'
import { mockReady, renderRoute } from '../test/render'
import { apiUrl, server } from '../test/server'

const MODEL: ModelInfo = {
  model_version: '1.0.0',
  framework: 'TensorFlow / Keras 3 (saved with Keras 3.15.1)',
  input_features: [],
  n_features: 30,
  default_threshold: 0.5,
  architecture: [
    { layer: 'Input', shape: 30 },
    { layer: 'Dense', units: 64, init: 'he_normal' },
  ],
  trained_metrics: { pr_auc: 0.7431, roc_auc: 0.9213, source: 'reports/evaluation_curves.png' },
  notes: ['V1-V28 are anonymised PCA components.'],
}

describe('Docs page', () => {
  beforeEach(() => mockReady())

  it('shows the SRS by default with its requirement IDs and no template text', async () => {
    renderRoute('/docs')
    expect(screen.getByRole('heading', { level: 1, name: 'Documentation' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'SRS' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('heading', { name: '1. Introduction' })).toBeInTheDocument()
    for (const id of ['P-1', 'P-8', 'S-8', 'M-6', 'PO-5', 'UC-01', 'UC-02']) {
      expect(screen.getAllByText(id).length).toBeGreaterThan(0)
    }
    expect(screen.getAllByText('Sir Ali Samad').length).toBeGreaterThan(0)
    expect(document.body).not.toHaveTextContent('Microsoft SQL Server 7')
    expect(document.body).not.toHaveTextContent('List each system interface')
    const menu = screen.getByRole('navigation', { name: 'Sections' })
    expect(
      within(menu).getByRole('link', { name: '3.5 Non-Functional Requirements' }),
    ).toHaveAttribute('href', '#srs-3-5')
    await screen.findByText('Online')
  })

  it('shows the 4 diagrams and enlarges one on click', async () => {
    renderRoute('/docs')
    const buttons = screen.getAllByRole('button', { name: /^Enlarge:/ })
    expect(buttons).toHaveLength(4)
    await userEvent.click(screen.getByRole('button', { name: 'Enlarge: Sequence Diagram' }))
    const dialog = screen.getByRole('dialog', { name: 'Sequence Diagram' })
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enlarge: Sequence Diagram' })).toHaveFocus()
    await screen.findByText('Online')
  })

  it('keeps the tab in the URL and lists all 13 endpoints on the API tab', async () => {
    const { router } = renderRoute('/docs')
    await userEvent.click(screen.getByRole('link', { name: 'API' }))
    expect(router.state.location.search).toBe('?tab=api')
    const endpointHeadings = screen
      .getAllByRole('heading', { level: 4 })
      .map((h) => h.textContent)
      .filter((t) => /^\d+\. (GET|POST|PATCH|DELETE) \//.test(t ?? ''))
    expect(endpointHeadings).toHaveLength(13)
    expect(endpointHeadings[0]).toBe('1. GET /health')
    expect(endpointHeadings[12]).toBe('13. DELETE /predictions/{id}')
    expect(
      screen.getByText('X-API-Key: <your key> on every endpoint except /health'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Errors' })).toBeInTheDocument()
    await screen.findByText('Online')
  })

  it('shows live model details and the planned-versus-current table', async () => {
    server.use(http.get(apiUrl('/model/info'), () => HttpResponse.json(MODEL)))
    renderRoute('/docs?tab=status')
    expect(await screen.findByText('0.9213')).toBeInTheDocument()
    expect(screen.getByText('0.7431')).toBeInTheDocument()
    expect(screen.getByText('Dense · units 64 · init he_normal')).toBeInTheDocument()
    expect(screen.getByText('V1-V28 are anonymised PCA components.')).toBeInTheDocument()
    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows.map((r) => within(r).getByRole('rowheader').textContent)).toEqual([
      'Login',
      'Roles',
      'Firestore',
      'Retraining',
      'Email alerts',
      'Docker',
      'Azure',
      'ROC curve report',
    ])
    expect(within(table).getAllByText('Future work')).toHaveLength(8)
  })

  it('shows a normal error when the backend is offline', async () => {
    server.use(http.get(apiUrl('/model/info'), () => HttpResponse.error()))
    renderRoute('/docs?tab=status')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getByText('Backend is offline')).toBeInTheDocument()
    // The rest of the tab still works.
    expect(screen.getAllByText('Future work')).toHaveLength(8)
  })

  it('folds the section menu behind a button', async () => {
    renderRoute('/docs')
    const toggle = screen.getByRole('button', { name: 'Sections' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await screen.findByText('Online')
  })
})

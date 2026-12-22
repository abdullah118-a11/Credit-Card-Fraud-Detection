import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockReady, renderRoute } from '../test/render'

describe('Home page', () => {
  it('shows the hero, steps, features, about and footer without calling the API', async () => {
    mockReady()
    renderRoute('/')
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Intelligent Credit Card Fraud Detection System',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    )
    expect(screen.getByRole('link', { name: 'Try a check' })).toHaveAttribute('href', '/check')

    // Example result built from the documented fraud sample (API documentation 4.5).
    expect(
      screen.getByRole('img', { name: 'Fraud probability 94.4%, threshold 50%' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/^Example result/)).toBeInTheDocument()
    expect(
      screen.getByText(
        'The probability is 94.4%, which is above the 50% threshold, so it is marked as fraud.',
      ),
    ).toBeInTheDocument()

    const steps = screen.getByRole('heading', { name: 'How it works' }).closest('section')!
    expect(
      within(steps)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Enter transaction', 'Prepare data', 'Neural network score', 'View result'])
    const features = screen.getByRole('heading', { name: 'What you can do' }).closest('section')!
    expect(
      within(features)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Fraud check', 'Dashboard', 'History'])
    expect(screen.getByText('Muhammad Abdullah')).toBeInTheDocument()
    expect(screen.getByText('Sir Ali Samad')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    await screen.findByText('Online')
  })
})

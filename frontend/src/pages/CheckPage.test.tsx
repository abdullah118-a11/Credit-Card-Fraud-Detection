import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Prediction } from '../api/types'
import { FRAUD_SAMPLE, GENUINE_SAMPLE } from '../lib/samples'
import { mockReady, renderRoute } from '../test/render'
import { apiUrl, server } from '../test/server'

function prediction(p: number, extra: Partial<Prediction> = {}): Prediction {
  return {
    id: 41,
    transaction_ref: null,
    batch_id: null,
    source: 'single',
    fraud_probability: p,
    threshold: 0.5,
    is_fraud: p >= 0.5,
    risk_level: p >= 0.7 ? 'high' : p >= 0.3 ? 'medium' : 'low',
    model_version: '1.0.0',
    latency_ms: 8.7,
    actual_is_fraud: null,
    feedback_note: null,
    feedback_at: null,
    created_at: '2026-12-22T10:20:48.190425',
    ...extra,
  }
}

const input = (name: string) => screen.getByLabelText(name, { selector: 'input' })

beforeEach(() => mockReady())

describe('CheckPage validation', () => {
  it('blocks an empty form with "Fill all required fields" and focuses Time', async () => {
    const user = userEvent.setup()
    renderRoute('/check')
    expect(screen.getByText('No result yet')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Fill all required fields')
    expect(input('Time')).toHaveFocus()
    expect(input('Time')).toHaveAttribute('aria-invalid', 'true')
  })

  it('opens the advanced section and focuses V1 when only V values are missing', async () => {
    const user = userEvent.setup()
    renderRoute('/check')
    const toggle = screen.getByRole('button', { name: /Advanced: V1 to V28/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await user.type(input('Time'), '0')
    await user.type(input('Amount'), '10')
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Fill all required fields')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(input('V1')).toHaveFocus()
  })

  it('rejects negative Time/Amount and text values without sending anything', async () => {
    let calls = 0
    server.use(
      http.post(apiUrl('/predictions'), () => {
        calls += 1
        return HttpResponse.json(prediction(0.1), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load fraud sample' }))
    await user.clear(input('Amount'))
    await user.type(input('Amount'), '-5')
    await user.click(screen.getByRole('button', { name: /Advanced/ }))
    await user.clear(input('V5'))
    await user.type(input('V5'), 'abc')
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))
    expect(await screen.findByText('Cannot be negative')).toBeInTheDocument()
    expect(screen.getByText('Enter a number')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Some values are not valid')
    expect(input('Amount')).toHaveFocus()
    expect(calls).toBe(0)
  })
})

describe('CheckPage submit', () => {
  it('sends one request when the form is submitted twice before validation finishes', async () => {
    let calls = 0
    server.use(
      http.post(apiUrl('/predictions'), async () => {
        calls += 1
        await delay(50)
        return HttpResponse.json(prediction(0.944), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load fraud sample' }))
    const form = screen.getByRole('button', { name: 'Check transaction' }).closest('form')!
    // Two submits in the same tick: the second arrives while async validation is still running.
    fireEvent.submit(form)
    fireEvent.submit(form)
    await screen.findByText('fraud probability')
    expect(calls).toBe(1)
    expect(screen.getByRole('button', { name: 'Load fraud sample' })).toBeEnabled()
  })

  it('sends the exact fraud sample and shows the result', async () => {
    let body: unknown
    server.use(
      http.post(apiUrl('/predictions'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(prediction(0.944), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load fraud sample' }))
    expect(input('Time')).toHaveValue('406')
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))

    expect(await screen.findByText('fraud probability')).toBeInTheDocument()
    expect(body).toEqual({ features: FRAUD_SAMPLE, threshold: 0.5 })
    expect(
      screen.getByRole('img', { name: 'Fraud probability 94.4%, threshold 50%' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Fraud')).toBeInTheDocument()
    expect(screen.getByText('High risk')).toBeInTheDocument()
    expect(
      screen.getByText(
        'The probability is 94.4%, which is above the 50% threshold, so it is marked as fraud.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('8.7 ms')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View details' })).toHaveAttribute(
      'href',
      '/history/41',
    )
  })

  it('shows the genuine sample result truthfully, even when it is flagged', async () => {
    let body: { features: unknown } | undefined
    server.use(
      http.post(apiUrl('/predictions'), async ({ request }) => {
        body = (await request.json()) as { features: unknown }
        return HttpResponse.json(prediction(0.62), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load genuine sample' }))
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))
    expect(
      await screen.findByText(
        'The probability is 62.0%, which is above the 50% threshold, so it is marked as fraud.',
      ),
    ).toBeInTheDocument()
    expect(body?.features).toEqual(GENUINE_SAMPLE)
    expect(screen.getByText('Medium risk')).toBeInTheDocument()
  })

  it('sends the chosen threshold', async () => {
    let threshold: unknown
    server.use(
      http.post(apiUrl('/predictions'), async ({ request }) => {
        threshold = ((await request.json()) as { threshold: number }).threshold
        return HttpResponse.json(prediction(0.62, { threshold: 0.7, is_fraud: false }), {
          status: 201,
        })
      }),
    )
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load genuine sample' }))
    const slider = screen.getByRole('slider', { name: 'Threshold' })
    // jsdom does not move range inputs with the keyboard, so set the value directly.
    fireEvent.change(slider, { target: { value: '0.7' } })
    expect(screen.getByText('70%')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))
    expect(
      await screen.findByText(/below the 70% threshold, so it is marked as genuine/),
    ).toBeInTheDocument()
    expect(threshold).toBeCloseTo(0.7)
  })

  it('saves one record per click: the button is disabled while checking', async () => {
    let calls = 0
    // Hold the response until the test releases it, so the second click is certain to
    // happen while the first request is still running.
    let release: () => void = () => {}
    const held = new Promise<void>((r) => (release = r))
    server.use(
      http.post(apiUrl('/predictions'), async () => {
        calls += 1
        await held
        return HttpResponse.json(prediction(0.944), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load fraud sample' }))
    const button = screen.getByRole('button', { name: 'Check transaction' })
    await user.click(button)
    expect(screen.getByRole('button', { name: 'Checking…' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Checking…' }))
    expect(screen.getByRole('button', { name: 'Load fraud sample' })).toBeDisabled()
    release()
    await screen.findByText('fraud probability')
    expect(calls).toBe(1)
  })

  it('maps a server 422 to the field', async () => {
    server.use(
      http.post(apiUrl('/predictions'), () =>
        HttpResponse.json(
          {
            detail: [
              {
                type: 'finite_number',
                loc: ['body', 'features', 'V5'],
                msg: 'Input should be a finite number',
              },
            ],
          },
          { status: 422 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load fraud sample' }))
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))
    expect(await screen.findByText('Input should be a finite number')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('The server rejected some values')
    await waitFor(() => expect(input('V5')).toHaveFocus())
  })

  it('keeps everything the user entered when the backend is offline', async () => {
    server.use(http.post(apiUrl('/predictions'), () => HttpResponse.error()))
    const user = userEvent.setup()
    renderRoute('/check')
    await user.click(screen.getByRole('button', { name: 'Load fraud sample' }))
    await user.click(screen.getByRole('button', { name: 'Check transaction' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Backend is offline')
    expect(input('Time')).toHaveValue('406')
    expect(input('V14')).toHaveValue('-4.2893')
    expect(screen.getByText('No result yet')).toBeInTheDocument()
  })
})

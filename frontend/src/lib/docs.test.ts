import { describe, expect, it } from 'vitest'
import { describeLayer, parseDocsTab } from './docs'

describe('parseDocsTab', () => {
  it('reads known tabs and falls back to the SRS', () => {
    expect(parseDocsTab(new URLSearchParams('tab=api'))).toBe('api')
    expect(parseDocsTab(new URLSearchParams('tab=status'))).toBe('status')
    expect(parseDocsTab(new URLSearchParams('tab=other'))).toBe('srs')
    expect(parseDocsTab(new URLSearchParams(''))).toBe('srs')
  })
})

describe('describeLayer', () => {
  it('lists the layer name and its settings', () => {
    expect(describeLayer({ layer: 'Dense', units: 64, init: 'he_normal' })).toBe(
      'Dense · units 64 · init he_normal',
    )
    expect(describeLayer({ layer: 'ReLU' })).toBe('ReLU')
    expect(describeLayer({ units: 1 })).toBe('Layer · units 1')
  })
})

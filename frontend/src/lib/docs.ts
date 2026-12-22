export type DocsTab = 'srs' | 'api' | 'status'

export const DOCS_TABS: { id: DocsTab; label: string }[] = [
  { id: 'srs', label: 'SRS' },
  { id: 'api', label: 'API' },
  { id: 'status', label: 'Project status' },
]

/** Reads ?tab= from the URL; anything unknown shows the SRS. */
export function parseDocsTab(search: URLSearchParams): DocsTab {
  const t = search.get('tab')
  return t === 'api' || t === 'status' ? t : 'srs'
}

/** "Dense · units 64 · init he_normal" for one layer from /model/info. */
export function describeLayer(layer: Record<string, unknown>): string {
  const name = typeof layer.layer === 'string' ? layer.layer : 'Layer'
  const rest = Object.entries(layer)
    .filter(([k]) => k !== 'layer')
    .map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
  return [name, ...rest].join(' · ')
}

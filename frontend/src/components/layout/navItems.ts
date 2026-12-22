export interface NavItem {
  to: string
  label: string
  /** Match the path exactly (only needed for "/"). */
  end?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home', end: true },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/check', label: 'Check' },
  // Not "end": /history/:id keeps History active.
  { to: '/history', label: 'History' },
  { to: '/docs', label: 'Docs' },
]

export const PROJECT_SHORT_NAME = 'Fraud Detection'

import type { RiskLevel } from '../../api/types'
import styles from './Badge.module.css'

type Tone = 'positive' | 'warning' | 'negative' | 'neutral'

function Badge({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      <span className={styles.dot} aria-hidden="true" />
      {children}
    </span>
  )
}

const RISK: Record<RiskLevel, { tone: Tone; label: string }> = {
  low: { tone: 'positive', label: 'Low risk' },
  medium: { tone: 'warning', label: 'Medium risk' },
  high: { tone: 'negative', label: 'High risk' },
}

/** Risk level from the API. Based on probability only. Always has a text label. */
export function RiskBadge({ level }: { level: RiskLevel }) {
  const r = RISK[level]
  return <Badge tone={r.tone}>{r.label}</Badge>
}

/** Decision from the API (is_fraud), which depends on the threshold. */
export function DecisionBadge({ isFraud }: { isFraud: boolean }) {
  return isFraud ? <Badge tone="negative">Fraud</Badge> : <Badge tone="positive">Genuine</Badge>
}

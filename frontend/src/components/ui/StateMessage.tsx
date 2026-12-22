import { CircleAlert, Inbox, WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'
import styles from './StateMessage.module.css'

interface StateMessageProps {
  kind: 'empty' | 'error' | 'offline'
  title: string
  text?: ReactNode
  /** One button or link. */
  action?: ReactNode
  /** Smaller version for use inside a card. */
  compact?: boolean
}

const ICON = { empty: Inbox, error: CircleAlert, offline: WifiOff }

/** Empty, error and offline states. Errors are announced to screen readers. */
export function StateMessage({ kind, title, text, action, compact }: StateMessageProps) {
  const Icon = ICON[kind]
  return (
    <div
      className={compact ? `${styles.state} ${styles.compact}` : styles.state}
      role={kind === 'empty' ? undefined : 'alert'}
    >
      <span className={`${styles.icon} ${styles[kind]}`} aria-hidden="true">
        <Icon size={compact ? 18 : 22} />
      </span>
      <p className={styles.title}>{title}</p>
      {text && <p className={styles.text}>{text}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}

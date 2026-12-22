import type { ReactNode } from 'react'
import styles from './Card.module.css'

interface CardProps {
  title?: ReactNode
  /** Short text under the title. */
  description?: ReactNode
  /** One small action at the right of the header (e.g. a link). */
  action?: ReactNode
  className?: string
  /** Set while the card's data is loading. */
  busy?: boolean
  children?: ReactNode
}

/** White card with no border or shadow. */
export function Card({ title, description, action, className, busy, children }: CardProps) {
  return (
    <section
      className={className ? `${styles.card} ${className}` : styles.card}
      aria-busy={busy || undefined}
    >
      {(title || action) && (
        <header className={styles.header}>
          <div className={styles.heading}>
            {title && <h2 className={styles.title}>{title}</h2>}
            {description && <p className={styles.description}>{description}</p>}
          </div>
          {action && <div className={styles.action}>{action}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

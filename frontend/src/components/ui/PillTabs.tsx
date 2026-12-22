import { Link, type To } from 'react-router'
import styles from './PillTabs.module.css'

interface PillTabsProps<T extends string> {
  label: string
  items: readonly { id: T; label: string; to: To }[]
  active: T
}

/**
 * A pill group of links whose state lives in the URL (so the back button works).
 * The active link is near-black, like the top navigation.
 */
export function PillTabs<T extends string>({ label, items, active }: PillTabsProps<T>) {
  return (
    <nav aria-label={label}>
      <ul className={styles.tabs}>
        {items.map((t) => (
          <li key={t.id}>
            <Link
              to={t.to}
              className={t.id === active ? `${styles.tab} ${styles.active}` : styles.tab}
              aria-current={t.id === active ? 'page' : undefined}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

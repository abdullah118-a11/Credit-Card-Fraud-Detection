import styles from './CategoryBars.module.css'

export interface CategoryDatum {
  label: string
  value: number
  /** Pastel colour of the bar. */
  tone: 'low' | 'medium' | 'high'
}

interface CategoryBarsProps {
  items: CategoryDatum[]
  formatValue?: (n: number) => string
}

/**
 * Pastel bars on hatched tracks. Each bar's length is its share of the total.
 * The label, count and share are real text, so the bars themselves are decorative.
 */
export function CategoryBars({ items, formatValue = (n) => String(n) }: CategoryBarsProps) {
  const total = items.reduce((sum, i) => sum + i.value, 0)

  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const share = total > 0 ? item.value / total : 0
        const pct = Math.round(share * 1000) / 10
        return (
          <li key={item.label} className={styles.row}>
            <div className={styles.meta}>
              <span className={styles.label}>{item.label}</span>
              <span className={styles.value}>
                <span className="num">{formatValue(item.value)}</span>
                <span className={styles.share}> · {pct.toFixed(1)}%</span>
              </span>
            </div>
            <div className={styles.track} aria-hidden="true">
              <div
                className={`${styles.fill} ${styles[item.tone]}`}
                style={{ width: `${share * 100}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

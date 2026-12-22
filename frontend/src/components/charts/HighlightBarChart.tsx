import styles from './HighlightBarChart.module.css'

export interface BarDatum {
  /** Short axis label, e.g. "Mon". */
  label: string
  /** Full label for screen readers and the tooltip, e.g. "Monday 21 December". */
  fullLabel?: string
  value: number
}

interface HighlightBarChartProps {
  data: BarDatum[]
  /** Index of the one bar to highlight in blue, or null for none. */
  highlightIndex: number | null
  /** Caption for the screen-reader table, e.g. "Transactions checked per day". */
  caption: string
  /** Column heading for the values in the screen-reader table. */
  valueName: string
  formatValue?: (n: number) => string
}

/**
 * Rounded grey bars with one blue highlight and a dashed callout pill above it.
 * The visual chart is hidden from assistive tech; an equivalent table is provided instead.
 */
export function HighlightBarChart({
  data,
  highlightIndex,
  caption,
  valueName,
  formatValue = (n) => String(n),
}: HighlightBarChartProps) {
  const max = Math.max(0, ...data.map((d) => d.value))

  return (
    <div className={styles.chart}>
      <div className={styles.plot} aria-hidden="true">
        {data.map((d, i) => {
          const highlighted = i === highlightIndex
          // Zero shows a small stub so every day is visible; others scale to the max.
          const pct = max > 0 ? Math.max((d.value / max) * 100, d.value > 0 ? 6 : 0) : 0
          return (
            <div
              key={`${d.label}-${i}`}
              className={styles.column}
              title={`${d.fullLabel ?? d.label}: ${formatValue(d.value)}`}
            >
              <div className={styles.barArea}>
                {highlighted && <span className={styles.callout}>{formatValue(d.value)}</span>}
                <div
                  className={highlighted ? `${styles.bar} ${styles.highlight}` : styles.bar}
                  style={{ height: pct > 0 ? `${pct}%` : undefined }}
                  data-empty={d.value === 0 || undefined}
                />
              </div>
              <span
                className={highlighted ? `${styles.label} ${styles.labelActive}` : styles.label}
              >
                {d.label}
              </span>
            </div>
          )
        })}
      </div>

      {/* A table ignores width: 1px, so the hiding class goes on a wrapper. */}
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">{valueName}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={`${d.label}-${i}`}>
                <th scope="row">
                  {d.fullLabel ?? d.label}
                  {i === highlightIndex ? ' (highest)' : ''}
                </th>
                <td>{formatValue(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

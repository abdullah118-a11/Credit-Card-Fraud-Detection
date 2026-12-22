import type { RiskLevel } from '../../api/types'
import { formatProbability, formatThreshold } from '../../lib/format'
import styles from './ProbabilityGauge.module.css'

interface ProbabilityGaugeProps {
  /** 0..1 */
  probability: number
  /** 0..1, marked with a tick on the arc. */
  threshold: number
  /** Colours the filled arc (low = positive, medium = warning, high = negative). */
  risk: RiskLevel
}

const R = 90
const CX = 100
const CY = 100
const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1)

/** Point on the arc for a value 0..1 (0 = left end, 1 = right end). */
function arcPoint(value: number, radius: number) {
  const angle = Math.PI * (1 - clamp01(value))
  return { x: CX + radius * Math.cos(angle), y: CY - radius * Math.sin(angle) }
}

/** A simple half-circle gauge with the probability in the middle and a threshold tick. */
export function ProbabilityGauge({ probability, threshold, risk }: ProbabilityGaugeProps) {
  const p = clamp01(probability)
  const inner = arcPoint(threshold, R - 16)
  const outer = arcPoint(threshold, R + 12)

  return (
    <div className={styles.gauge}>
      <svg
        viewBox="0 0 200 112"
        className={styles.svg}
        role="img"
        aria-label={`Fraud probability ${formatProbability(probability)}, threshold ${formatThreshold(threshold)}`}
      >
        <path
          className={styles.track}
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          pathLength={100}
        />
        {p > 0 && (
          <path
            className={`${styles.fill} ${styles[risk]}`}
            d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
            pathLength={100}
            strokeDasharray={`${p * 100} 100`}
          />
        )}
        <line className={styles.tick} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />
      </svg>
      <div className={styles.readout} aria-hidden="true">
        <span className={`${styles.value} num`}>{formatProbability(probability)}</span>
        <span className={styles.caption}>fraud probability</span>
      </div>
    </div>
  )
}

import styles from './Skeleton.module.css'

/** Grey placeholder shown while data loads. Hidden from screen readers; the card sets aria-busy. */
export function Skeleton({
  height = 16,
  width = '100%',
}: {
  height?: number | string
  width?: number | string
}) {
  return <span className={styles.skeleton} style={{ height, width }} aria-hidden="true" />
}

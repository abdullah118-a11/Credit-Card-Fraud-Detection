import styles from './Logo.module.css'

/** Original mark: a white shield in a blue circle. Decorative; the link around it carries the name. */
export function Logo() {
  return (
    <svg
      className={styles.mark}
      viewBox="0 0 36 36"
      width="36"
      height="36"
      aria-hidden="true"
      focusable="false"
    >
      <circle className={styles.circle} cx="18" cy="18" r="18" />
      <path
        className={styles.shield}
        d="M18 8.5l7 2.8v5.1c0 4.6-2.9 8.5-7 9.9-4.1-1.4-7-5.3-7-9.9v-5.1l7-2.8z"
      />
    </svg>
  )
}

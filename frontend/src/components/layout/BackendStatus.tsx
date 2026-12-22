import { useReadiness } from '../../api/hooks'
import styles from './BackendStatus.module.css'

type Status = 'checking' | 'online' | 'offline'

const LABEL: Record<Status, string> = {
  checking: 'Checking',
  online: 'Online',
  offline: 'Offline',
}

/** Polls /health/ready every 30 seconds. "Online" only when the API reports ready. */
export function BackendStatus() {
  const { data, isPending, isError } = useReadiness({ refetchInterval: 30_000, retry: false })

  // isError is checked before data: after a failed poll, TanStack keeps the last good data.
  const status: Status = isPending
    ? 'checking'
    : isError || data?.status !== 'ready'
      ? 'offline'
      : 'online'

  return (
    <p className={styles.status} data-status={status} role="status" aria-live="polite">
      <span className={styles.dot} aria-hidden="true" />
      <span>
        <span className={styles.visuallyHidden}>Backend: </span>
        {LABEL[status]}
      </span>
    </p>
  )
}

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { friendlyMessage, isApiError } from '../api/client'
import { usePredictions } from '../api/hooks'
import { PageHeader } from '../components/layout/PageHeader'
import { DecisionBadge, RiskBadge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { PillTabs } from '../components/ui/PillTabs'
import { Skeleton } from '../components/ui/Skeleton'
import { StateMessage } from '../components/ui/StateMessage'
import { formatApiDateTime } from '../lib/dates'
import { DASH, formatCount, formatProbability } from '../lib/format'
import {
  HISTORY_TABS,
  historyListParams,
  historySearch,
  pageCount,
  pageRange,
  parseHistorySearch,
  type HistoryBackState,
  type HistoryTab,
} from '../lib/history'
import styles from './HistoryPage.module.css'

const EMPTY: Record<HistoryTab, { title: string; text: string }> = {
  all: {
    title: 'No transactions checked yet',
    text: 'Every transaction you check is saved here.',
  },
  fraud: {
    title: 'No transactions marked as fraud',
    text: 'Checks at or above their threshold appear here.',
  },
  genuine: {
    title: 'No transactions marked as genuine',
    text: 'Checks below their threshold appear here.',
  },
}

export default function HistoryPage() {
  const [searchParams] = useSearchParams()
  const view = parseHistorySearch(searchParams)
  const navigate = useNavigate()
  const q = usePredictions(historyListParams(view))

  // The detail page's back link returns to this exact tab and page.
  const backState: HistoryBackState = { backTo: `/history${historySearch(view)}` }
  const goToPage = (page: number) => navigate({ search: historySearch({ ...view, page }) })
  const open = (id: number) => navigate(`/history/${id}`, { state: backState })

  const data = q.data
  const pages = data ? pageCount(data.total) : 1

  let body
  if (q.isError && !data) {
    const offline = isApiError(q.error) && q.error.kind === 'network'
    body = (
      <StateMessage
        kind={offline ? 'offline' : 'error'}
        title={offline ? 'Backend is offline' : 'Could not load the history'}
        text={offline ? 'Start the backend, then try again.' : friendlyMessage(q.error)}
        action={
          <Button variant="grey" onClick={() => void q.refetch()}>
            Try again
          </Button>
        }
      />
    )
  } else if (!data) {
    body = (
      <div className={styles.stack}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} height={44} />
        ))}
      </div>
    )
  } else if (data.total === 0) {
    body = (
      <StateMessage
        kind="empty"
        title={EMPTY[view.tab].title}
        text={EMPTY[view.tab].text}
        action={
          view.tab === 'all' ? <ButtonLink to="/check">Check a transaction</ButtonLink> : null
        }
      />
    )
  } else if (data.items.length === 0) {
    body = (
      <StateMessage
        kind="empty"
        title={`There is no page ${formatCount(view.page)}`}
        text={`This list has ${formatCount(pages)} ${pages === 1 ? 'page' : 'pages'}.`}
        action={
          <ButtonLink variant="grey" to={{ search: historySearch({ ...view, page: 1 }) }}>
            Go to page 1
          </ButtonLink>
        }
      />
    )
  } else {
    const { first, last } = pageRange(view.page, data.items.length)
    body = (
      <>
        <div className={q.isPlaceholderData ? `${styles.list} ${styles.stale}` : styles.list}>
          <table className={styles.table}>
            <caption className="sr-only">
              Checked transactions, newest first. Page {view.page} of {pages}.
            </caption>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Reference</th>
                <th scope="col">Probability</th>
                <th scope="col">Risk</th>
                <th scope="col">Decision</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p.id} className={styles.row} onClick={() => open(p.id)}>
                  <td className={styles.id}>
                    {/* The link gives keyboard and screen-reader access; the row click is a mouse shortcut. */}
                    <Link
                      to={`/history/${p.id}`}
                      state={backState}
                      className={styles.rowLink}
                      onClick={(e) => e.stopPropagation()}
                    >
                      #{p.id}
                    </Link>
                  </td>
                  <td
                    className={p.transaction_ref ? styles.ref : `${styles.ref} ${styles.refEmpty}`}
                  >
                    {p.transaction_ref || DASH}
                  </td>
                  <td className={`${styles.prob} num`}>{formatProbability(p.fraud_probability)}</td>
                  <td className={styles.badge}>
                    <RiskBadge level={p.risk_level} />
                  </td>
                  <td className={styles.badge}>
                    <DecisionBadge isFraud={p.is_fraud} />
                  </td>
                  <td className={styles.time}>
                    <time dateTime={`${p.created_at}Z`}>{formatApiDateTime(p.created_at)}</time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <nav className={styles.pager} aria-label="Pages">
          <p className={styles.count} aria-live="polite">
            <span className="num">
              {formatCount(first)}–{formatCount(last)}
            </span>{' '}
            of <span className="num">{formatCount(data.total)}</span>
          </p>
          <div className={styles.pagerButtons}>
            <Button
              variant="grey"
              size="sm"
              icon={<ChevronLeft size={16} aria-hidden="true" />}
              disabled={view.page <= 1}
              onClick={() => goToPage(view.page - 1)}
            >
              Previous
            </Button>
            <span className={styles.pageOf}>
              Page <span className="num">{formatCount(view.page)}</span> of{' '}
              <span className="num">{formatCount(pages)}</span>
            </span>
            <Button
              variant="grey"
              size="sm"
              disabled={view.page >= pages}
              onClick={() => goToPage(view.page + 1)}
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </nav>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="History"
        subtitle="Every transaction the model has checked, newest first. Open one to see its inputs and record whether it was correct."
      />

      <Card busy={q.isFetching && !q.isError}>
        <PillTabs
          label="Filter by decision"
          active={view.tab}
          items={HISTORY_TABS.map((t) => ({
            ...t,
            to: { search: historySearch({ tab: t.id, page: 1 }) },
          }))}
        />
        {body}
      </Card>
    </>
  )
}

import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { friendlyMessage, isApiError } from '../api/client'
import { usePredictions, useStats, useStatsForPeriods } from '../api/hooks'
import { queryKeys } from '../api/queryKeys'
import type { Prediction } from '../api/types'
import { CategoryBars } from '../components/charts/CategoryBars'
import { HighlightBarChart } from '../components/charts/HighlightBarChart'
import { PageHeader } from '../components/layout/PageHeader'
import { DecisionBadge, RiskBadge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Skeleton } from '../components/ui/Skeleton'
import { StateMessage } from '../components/ui/StateMessage'
import { busiestIndex, lastLocalDays, riskCounts } from '../lib/dashboard'
import { formatApiDateTime } from '../lib/dates'
import { formatCount, formatProbability, formatRate } from '../lib/format'
import styles from './DashboardPage.module.css'

/** Refresh when the page opens and every 30 seconds. */
const LIVE = { refetchInterval: 30_000, staleTime: 0 } as const

const predictionName = (p: Prediction) => p.transaction_ref || `#${p.id}`

function CardError({ error }: { error: unknown }) {
  return (
    <StateMessage
      compact
      kind={isApiError(error) && error.kind === 'network' ? 'offline' : 'error'}
      title="Could not load this card"
      text={friendlyMessage(error)}
    />
  )
}

/* ------------------------------- top row ------------------------------- */

function LastSevenDaysCard() {
  const days = lastLocalDays(7)
  const results = useStatsForPeriods(
    days.map((d) => d.range),
    LIVE,
  )
  const pending = results.some((r) => r.isPending)
  const failed = results.find((r) => r.isError)

  const values = results.map((r) => r.data?.total_predictions ?? 0)
  const highlight = busiestIndex(values)
  const week = values.reduce((a, b) => a + b, 0)

  return (
    <Card
      className={styles.chart}
      title="Last 7 days"
      description="Transactions checked per day. The busiest day is highlighted."
      busy={pending}
    >
      {failed ? (
        <CardError error={failed.error} />
      ) : pending ? (
        <Skeleton height={240} />
      ) : (
        <>
          <HighlightBarChart
            data={days.map((d, i) => ({
              label: d.label,
              fullLabel: d.fullLabel,
              value: values[i] ?? 0,
            }))}
            highlightIndex={highlight}
            caption="Transactions checked per day, last 7 days"
            valueName="Transactions checked"
            formatValue={(n) => formatCount(n)}
          />
          <p className={styles.chartFoot}>
            <span className="num">{formatCount(week)}</span> checked in the last 7 days
          </p>
        </>
      )}
    </Card>
  )
}

function Kpi({ label, value, note }: { label: string; value: string | null; note: string }) {
  return (
    <Card className={styles.kpi} busy={value === null}>
      <p className={styles.kpiLabel}>{label}</p>
      {value === null ? (
        <Skeleton height={36} width="60%" />
      ) : (
        <p className={`${styles.kpiValue} num`}>{value}</p>
      )}
      <p className={styles.kpiNote}>{note}</p>
    </Card>
  )
}

function RecentFraudCard() {
  const q = usePredictions({ is_fraud: true, page_size: 4 }, LIVE)
  return (
    <Card
      className={styles.fraud}
      title="Recent fraud"
      description="Newest transactions marked as fraud"
      busy={q.isPending}
    >
      {q.isError ? (
        <CardError error={q.error} />
      ) : q.isPending ? (
        <div className={styles.stack}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={44} />
          ))}
        </div>
      ) : q.data.items.length === 0 ? (
        <StateMessage compact kind="empty" title="Nothing marked as fraud yet" />
      ) : (
        <ol className={styles.timeline}>
          {q.data.items.map((p) => (
            <li key={p.id} className={styles.event}>
              <span className={styles.eventDot} aria-hidden="true" />
              <div className={styles.eventBody}>
                <Link to={`/history/${p.id}`} className={styles.eventName}>
                  {predictionName(p)}
                </Link>
                <span className={styles.eventMeta}>
                  <span className="num">{formatProbability(p.fraud_probability)}</span> fraud
                  probability
                </span>
              </div>
              <time className={styles.eventTime} dateTime={`${p.created_at}Z`}>
                {formatApiDateTime(p.created_at, {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </time>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

/* ------------------------------ bottom row ----------------------------- */

function LatestChecksCard() {
  const q = usePredictions({ page_size: 5 }, LIVE)
  const navigate = useNavigate()
  return (
    <Card
      className={styles.latest}
      title="Latest checks"
      description="The 5 newest predictions"
      busy={q.isPending}
    >
      {q.isError ? (
        <CardError error={q.error} />
      ) : q.isPending ? (
        <div className={styles.stack}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={40} />
          ))}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Probability</th>
                <th scope="col">Risk</th>
                <th scope="col">Decision</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {q.data.items.map((p) => (
                <tr key={p.id} className={styles.row} onClick={() => navigate(`/history/${p.id}`)}>
                  <td>
                    {/* The link gives keyboard and screen-reader access; the row click is a mouse shortcut. */}
                    <Link
                      to={`/history/${p.id}`}
                      className={styles.rowLink}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {predictionName(p)}
                    </Link>
                  </td>
                  <td className="num">{formatProbability(p.fraud_probability)}</td>
                  <td>
                    <RiskBadge level={p.risk_level} />
                  </td>
                  <td>
                    <DecisionBadge isFraud={p.is_fraud} />
                  </td>
                  <td className={styles.time}>{formatApiDateTime(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function RiskLevelsCard() {
  const all = usePredictions({ page_size: 1 }, LIVE)
  const atLeast03 = usePredictions({ page_size: 1, min_probability: 0.3 }, LIVE)
  const atLeast07 = usePredictions({ page_size: 1, min_probability: 0.7 }, LIVE)
  const queries = [all, atLeast03, atLeast07]
  const failed = queries.find((q) => q.isError)
  const pending = queries.some((q) => q.isPending)

  return (
    <Card
      className={styles.risk}
      title="Risk levels"
      description="By fraud probability: low below 30%, medium 30% to 70%, high 70% and above."
      busy={pending}
    >
      {failed ? (
        <CardError error={failed.error} />
      ) : pending || !all.data || !atLeast03.data || !atLeast07.data ? (
        <div className={styles.stack}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={48} />
          ))}
        </div>
      ) : (
        (() => {
          const c = riskCounts(all.data.total, atLeast03.data.total, atLeast07.data.total)
          return (
            <CategoryBars
              formatValue={(n) => formatCount(n)}
              items={[
                { label: 'Low', value: c.low, tone: 'low' },
                { label: 'Medium', value: c.medium, tone: 'medium' },
                { label: 'High', value: c.high, tone: 'high' },
              ]}
            />
          )
        })()
      )}
    </Card>
  )
}

/* --------------------------------- page -------------------------------- */

export default function DashboardPage() {
  const stats = useStats({}, LIVE)
  const qc = useQueryClient()

  const header = (
    <PageHeader
      title="Fraud Detection Dashboard"
      subtitle="Live figures from every transaction the model has checked."
      action={
        <ButtonLink to="/check" icon={<Plus size={18} aria-hidden="true" />}>
          New check
        </ButtonLink>
      }
    />
  )

  // Offline or failing: show no numbers at all, not even stale ones.
  if (stats.isError) {
    return (
      <>
        {header}
        <Card>
          <StateMessage
            kind={stats.error.kind === 'network' ? 'offline' : 'error'}
            title={
              stats.error.kind === 'network' ? 'Backend is offline' : 'Could not load the dashboard'
            }
            text={
              stats.error.kind === 'network'
                ? 'Start the FastAPI backend, then try again. The page also retries every 30 seconds.'
                : friendlyMessage(stats.error)
            }
            action={
              <Button
                variant="grey"
                onClick={() => void qc.refetchQueries({ queryKey: queryKeys.predictions.all })}
              >
                Try again
              </Button>
            }
          />
        </Card>
      </>
    )
  }

  if (stats.data && stats.data.total_predictions === 0) {
    return (
      <>
        {header}
        <Card>
          <StateMessage
            kind="empty"
            title="No transactions checked yet"
            text="Check a transaction and its result will appear here."
            action={<ButtonLink to="/check">Check a transaction</ButtonLink>}
          />
        </Card>
      </>
    )
  }

  const s = stats.data
  return (
    <>
      {header}
      <div className={styles.grid}>
        <LastSevenDaysCard />
        <div className={styles.kpis}>
          <Kpi
            label="Total checked"
            value={s ? formatCount(s.total_predictions) : null}
            note="All saved predictions"
          />
          <Kpi
            label="Flagged as fraud"
            value={s ? formatCount(s.flagged_fraud) : null}
            note="At the threshold used for each check"
          />
          <Kpi
            label="Fraud rate"
            value={s ? formatRate(s.flagged_fraud_rate) : null}
            note="Share of checks flagged as fraud"
          />
        </div>
        <RecentFraudCard />
        <LatestChecksCard />
        <RiskLevelsCard />
      </div>
    </>
  )
}

import { ArrowLeft, Check } from 'lucide-react'
import { useLocation, useParams } from 'react-router'
import { friendlyMessage, isApiError } from '../api/client'
import { usePrediction, useSubmitFeedback } from '../api/hooks'
import { FEATURE_NAMES, type PredictionDetail } from '../api/types'
import { PageHeader } from '../components/layout/PageHeader'
import { DecisionBadge, RiskBadge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ProbabilityGauge } from '../components/ui/ProbabilityGauge'
import { Skeleton } from '../components/ui/Skeleton'
import { StateMessage } from '../components/ui/StateMessage'
import { formatApiDateTime } from '../lib/dates'
import { formatAmount, formatLatency, formatThreshold } from '../lib/format'
import { backLinkFrom, parsePredictionId } from '../lib/history'
import styles from './PredictionPage.module.css'

const V_FEATURES = FEATURE_NAMES.filter((f) => f !== 'Time' && f !== 'Amount')

/* -------------------------------- summary -------------------------------- */

function SummaryCard({ p }: { p: PredictionDetail }) {
  return (
    <Card className={styles.summary} title="Summary">
      <ProbabilityGauge
        probability={p.fraud_probability}
        threshold={p.threshold}
        risk={p.risk_level}
      />
      <div className={styles.badges}>
        <div className={styles.badgeItem}>
          <span className={styles.label}>Decision</span>
          <DecisionBadge isFraud={p.is_fraud} />
        </div>
        <div className={styles.badgeItem}>
          <span className={styles.label}>Risk level</span>
          <RiskBadge level={p.risk_level} />
        </div>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Threshold</dt>
          <dd className="num">{formatThreshold(p.threshold)}</dd>
        </div>
        <div>
          <dt>Model version</dt>
          <dd>{p.model_version}</dd>
        </div>
        <div>
          <dt>Checked</dt>
          <dd>
            <time dateTime={`${p.created_at}Z`}>{formatApiDateTime(p.created_at)}</time>
          </dd>
        </div>
        <div>
          <dt>Model time</dt>
          <dd className="num">{formatLatency(p.latency_ms)}</dd>
        </div>
      </dl>
    </Card>
  )
}

/* -------------------------------- feedback -------------------------------- */

const CHOICES = [
  { value: true, label: 'It was fraud' },
  { value: false, label: 'It was genuine' },
] as const

function FeedbackCard({ p }: { p: PredictionDetail }) {
  const feedback = useSubmitFeedback()
  const saved = p.actual_is_fraud

  function choose(value: boolean) {
    if (feedback.isPending || saved === value) return
    feedback.mutate({ id: p.id, body: { actual_is_fraud: value } })
  }

  return (
    <Card
      className={styles.feedback}
      title="Was this prediction correct?"
      description={`The model marked this transaction as ${p.is_fraud ? 'fraud' : 'genuine'}. Tell us what it really was.`}
    >
      <div className={styles.choices} role="group" aria-label="What the transaction really was">
        {CHOICES.map((c) => (
          <Button
            key={c.label}
            variant={saved === c.value ? 'primary' : 'grey'}
            aria-pressed={saved === c.value}
            disabled={feedback.isPending}
            icon={saved === c.value ? <Check size={18} aria-hidden="true" /> : undefined}
            onClick={() => choose(c.value)}
          >
            {c.label}
          </Button>
        ))}
      </div>

      <div aria-live="polite" className={styles.feedbackStatus}>
        {feedback.isPending ? (
          <p className={styles.muted}>Saving…</p>
        ) : feedback.isError ? (
          <p className={styles.error} role="alert">
            Could not save your answer: {friendlyMessage(feedback.error)}
          </p>
        ) : saved !== null ? (
          <p>
            Saved: it was <strong>{saved ? 'fraud' : 'genuine'}</strong>, so the prediction was{' '}
            <strong>{saved === p.is_fraud ? 'correct' : 'wrong'}</strong>.{' '}
            {p.feedback_at && (
              <span className={styles.muted}>
                Saved <time dateTime={`${p.feedback_at}Z`}>{formatApiDateTime(p.feedback_at)}</time>
                . Choose the other answer to change it.
              </span>
            )}
          </p>
        ) : (
          <p className={styles.muted}>No answer saved yet.</p>
        )}
      </div>
    </Card>
  )
}

/* --------------------------------- inputs --------------------------------- */

function InputsCard({ p }: { p: PredictionDetail }) {
  return (
    <Card
      className={styles.inputs}
      title="Input values"
      description="The 30 values the model received. V1 to V28 are anonymised values from the dataset."
    >
      <dl className={styles.main}>
        <div>
          <dt>Time</dt>
          <dd className="num">{p.features.Time}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd className="num">{formatAmount(p.features.Amount)}</dd>
        </div>
      </dl>
      <dl className={styles.grid}>
        {V_FEATURES.map((f) => (
          <div key={f}>
            <dt>{f}</dt>
            <dd className="num">{p.features[f]}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

/* ---------------------------------- page ---------------------------------- */

export default function PredictionPage() {
  const params = useParams()
  const location = useLocation()
  const id = parsePredictionId(params.id)
  const q = usePrediction(id ?? undefined)
  const backTo = backLinkFrom(location.state)

  const back = (
    <ButtonLink
      to={backTo}
      variant="grey"
      size="sm"
      className={styles.back}
      icon={<ArrowLeft size={16} aria-hidden="true" />}
    >
      Back to history
    </ButtonLink>
  )

  const notFound = id === null || (q.isError && isApiError(q.error) && q.error.status === 404)

  let content
  if (notFound) {
    content = (
      <>
        <PageHeader title="Prediction not found" />
        <Card>
          <StateMessage
            kind="error"
            title={
              id === null
                ? `“${params.id ?? ''}” is not a valid prediction ID`
                : `There is no prediction #${id}`
            }
            text={
              id === null
                ? 'Prediction IDs are whole numbers, such as 12.'
                : 'It may have been deleted, or the link is wrong.'
            }
          />
        </Card>
      </>
    )
  } else if (q.isError) {
    const offline = isApiError(q.error) && q.error.kind === 'network'
    content = (
      <>
        <PageHeader title={`Prediction #${id}`} />
        <Card>
          <StateMessage
            kind={offline ? 'offline' : 'error'}
            title={offline ? 'Backend is offline' : 'Could not load this prediction'}
            text={offline ? 'Start the backend, then try again.' : friendlyMessage(q.error)}
            action={
              <Button variant="grey" onClick={() => void q.refetch()}>
                Try again
              </Button>
            }
          />
        </Card>
      </>
    )
  } else if (!q.data) {
    content = (
      <>
        <PageHeader title={`Prediction #${id}`} />
        <div className={styles.layout} aria-busy="true">
          <Card className={styles.summary}>
            <Skeleton height={160} />
            <Skeleton height={24} width="60%" />
            <Skeleton height={60} />
          </Card>
          <Card className={styles.feedback}>
            <Skeleton height={24} width="50%" />
            <Skeleton height={44} />
          </Card>
          <Card className={styles.inputs}>
            <Skeleton height={220} />
          </Card>
        </div>
      </>
    )
  } else {
    const p = q.data
    content = (
      <>
        <PageHeader
          title={`Prediction #${p.id}`}
          subtitle={p.transaction_ref ? `Reference: ${p.transaction_ref}` : undefined}
        />
        <div className={styles.layout}>
          <SummaryCard p={p} />
          <FeedbackCard p={p} />
          <InputsCard p={p} />
        </div>
      </>
    )
  }

  return (
    <>
      {back}
      {content}
    </>
  )
}

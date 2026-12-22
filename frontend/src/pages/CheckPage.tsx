import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, ChevronDown, FlaskConical, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { useForm, useWatch, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { fieldErrorsFrom422, friendlyMessage } from '../api/client'
import { usePredict } from '../api/hooks'
import {
  FEATURE_NAMES,
  type FeatureName,
  type Prediction,
  type TransactionFeatures,
} from '../api/types'
import { PageHeader } from '../components/layout/PageHeader'
import { DecisionBadge, RiskBadge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ProbabilityGauge } from '../components/ui/ProbabilityGauge'
import { Skeleton } from '../components/ui/Skeleton'
import { StateMessage } from '../components/ui/StateMessage'
import {
  checkFormSchema,
  DEFAULT_THRESHOLD,
  DISPLAY_ORDER,
  emptyFeatureValues,
  featuresToFormValues,
  FILL_ALL_MESSAGE,
  formValuesToFeatures,
  REQUIRED_MESSAGE,
  V_FEATURES,
  type CheckFormValues,
} from '../lib/checkForm'
import { explainDecision } from '../lib/explain'
import { formatLatency, formatThreshold } from '../lib/format'
import { FRAUD_SAMPLE, GENUINE_SAMPLE } from '../lib/samples'
import styles from './CheckPage.module.css'

const INVALID_MESSAGE = 'Some values are not valid. Check the highlighted fields.'

/* ------------------------------- input field ------------------------------ */

interface FieldProps {
  name: FeatureName
  register: UseFormRegister<CheckFormValues>
  error?: string
  /** Time and Amount cannot be negative, so a decimal keypad is fine for them. */
  decimalKeypad?: boolean
  hint?: string
}

function FeatureField({ name, register, error, decimalKeypad, hint }: FieldProps) {
  const id = `f-${name}`
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : '']
    .filter(Boolean)
    .join(' ')
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {name}
      </label>
      <input
        id={id}
        type="text"
        inputMode={decimalKeypad ? 'decimal' : 'text'}
        autoComplete="off"
        spellCheck={false}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...register(`features.${name}`)}
      />
      {hint && (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className={styles.error}>
          {error}
        </span>
      )}
    </div>
  )
}

/* -------------------------------- result card ------------------------------ */

function ResultCard({ pending, result }: { pending: boolean; result: Prediction | undefined }) {
  return (
    <Card className={styles.result} title="Result" busy={pending}>
      <div aria-live="polite">
        {pending ? (
          <div className={styles.resultLoading}>
            <Skeleton height={150} />
            <Skeleton height={20} width="70%" />
            <p className={styles.muted}>Checking the transaction…</p>
          </div>
        ) : result ? (
          <div className={styles.resultBody}>
            <ProbabilityGauge
              probability={result.fraud_probability}
              threshold={result.threshold}
              risk={result.risk_level}
            />
            <div className={styles.badges}>
              <div className={styles.badgeItem}>
                <span className={styles.badgeLabel}>Decision</span>
                <DecisionBadge isFraud={result.is_fraud} />
              </div>
              <div className={styles.badgeItem}>
                <span className={styles.badgeLabel}>Risk level</span>
                <RiskBadge level={result.risk_level} />
              </div>
            </div>
            <p className={styles.sentence}>{explainDecision(result)}</p>
            <dl className={styles.facts}>
              <div>
                <dt>Threshold used</dt>
                <dd className="num">{formatThreshold(result.threshold)}</dd>
              </div>
              <div>
                <dt>Model time</dt>
                <dd className="num">{formatLatency(result.latency_ms)}</dd>
              </div>
            </dl>
            <ButtonLink
              to={`/history/${result.id}`}
              variant="grey"
              className={styles.details}
              icon={<ArrowRight size={18} aria-hidden="true" />}
            >
              View details
            </ButtonLink>
          </div>
        ) : (
          <StateMessage
            kind="empty"
            title="No result yet"
            text="Enter the transaction values or load a sample, then press Check transaction."
          />
        )}
      </div>
    </Card>
  )
}

/* ---------------------------------- page ---------------------------------- */

export default function CheckPage() {
  const predict = usePredict()
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [formMessage, setFormMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setError,
    setFocus,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CheckFormValues>({
    resolver: zodResolver(checkFormSchema),
    defaultValues: { features: emptyFeatureValues(), threshold: DEFAULT_THRESHOLD },
    // Focus is handled below so the advanced section can be opened first.
    shouldFocusError: false,
  })
  const threshold = useWatch({ control, name: 'threshold' })

  const featureError = (n: FeatureName) => errors.features?.[n]?.message
  const advancedErrorCount = V_FEATURES.filter((n) => errors.features?.[n]).length

  /** Focus the first field with a problem, in on-screen order, opening the advanced section if needed. */
  function focusFirst(names: FeatureName[]) {
    const first = DISPLAY_ORDER.find((n) => names.includes(n))
    if (!first) return
    if (V_FEATURES.includes(first) && !advancedOpen) flushSync(() => setAdvancedOpen(true))
    setFocus(`features.${first}`)
  }

  /**
   * One click saves one record. Validation is async, so isPending alone leaves a gap between
   * the click and the request; this flag is set synchronously on submit and cleared only when
   * validation fails or the request settles.
   */
  const inFlight = useRef(false)
  function onFormSubmit(e: FormEvent<HTMLFormElement>) {
    if (inFlight.current) {
      e.preventDefault()
      return
    }
    inFlight.current = true
    void handleSubmit(onValid, onInvalid)(e)
  }

  function onInvalid(errs: FieldErrors<CheckFormValues>) {
    inFlight.current = false
    const bad = DISPLAY_ORDER.filter((n) => errs.features?.[n])
    const missing = bad.some((n) => errs.features?.[n]?.message === REQUIRED_MESSAGE)
    setFormMessage(missing ? FILL_ALL_MESSAGE : INVALID_MESSAGE)
    focusFirst(bad)
  }

  function onValid(values: CheckFormValues) {
    setFormMessage(null)
    predict.mutate(
      { features: formValuesToFeatures(values.features), threshold: values.threshold },
      {
        onSettled: () => {
          inFlight.current = false
        },
        onError: (err) => {
          if (err.status !== 422) return
          const fields = fieldErrorsFrom422(err.detail)
          const named: FeatureName[] = []
          for (const [key, message] of Object.entries(fields)) {
            if ((FEATURE_NAMES as readonly string[]).includes(key)) {
              named.push(key as FeatureName)
              setError(`features.${key as FeatureName}`, { type: 'server', message })
            } else if (key === 'threshold') {
              setError('threshold', { type: 'server', message })
            }
          }
          setFormMessage(
            named.length > 0
              ? 'The server rejected some values. Check the highlighted fields.'
              : friendlyMessage(err),
          )
          focusFirst(named)
        },
      },
    )
  }

  function loadSample(sample: TransactionFeatures) {
    reset({ features: featuresToFormValues(sample), threshold: getValues('threshold') })
    setFormMessage(null)
    predict.reset()
  }

  const busy = isSubmitting || predict.isPending
  const alert =
    formMessage ??
    (predict.isError && predict.error.status !== 422 ? friendlyMessage(predict.error) : null)

  return (
    <>
      <PageHeader
        title="Check a transaction"
        subtitle="Enter the 30 values of a card transaction, or load a sample, and the neural network returns the probability of fraud."
      />

      <div className={styles.layout}>
        <Card title="Transaction">
          <div className={styles.samples}>
            <Button
              variant="grey"
              size="sm"
              icon={<ShieldCheck size={16} aria-hidden="true" />}
              disabled={busy}
              onClick={() => loadSample(GENUINE_SAMPLE)}
            >
              Load genuine sample
            </Button>
            <Button
              variant="grey"
              size="sm"
              icon={<ShieldAlert size={16} aria-hidden="true" />}
              disabled={busy}
              onClick={() => loadSample(FRAUD_SAMPLE)}
            >
              Load fraud sample
            </Button>
          </div>

          <form className={styles.form} onSubmit={onFormSubmit} noValidate>
            <div className={styles.mainFields}>
              <FeatureField
                name="Time"
                register={register}
                error={featureError('Time')}
                decimalKeypad
                hint="Seconds since the first transaction in the dataset"
              />
              <FeatureField
                name="Amount"
                register={register}
                error={featureError('Amount')}
                decimalKeypad
                hint="Transaction amount"
              />
            </div>

            <div className={styles.advanced}>
              <button
                type="button"
                className={styles.advancedToggle}
                aria-expanded={advancedOpen}
                aria-controls="advanced-fields"
                onClick={() => setAdvancedOpen((o) => !o)}
              >
                <span>
                  Advanced: V1 to V28
                  {!advancedOpen && advancedErrorCount > 0 && (
                    <span className={styles.toggleError}>
                      {' '}
                      · {advancedErrorCount} {advancedErrorCount === 1 ? 'needs' : 'need'} attention
                    </span>
                  )}
                </span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className={advancedOpen ? styles.chevronOpen : styles.chevron}
                />
              </button>
              {/* Always mounted so values are kept; hidden while collapsed. */}
              <div id="advanced-fields" className={styles.advancedBody} hidden={!advancedOpen}>
                <p className={styles.muted}>
                  V1 to V28 are anonymised values from the dataset. They have no readable meaning,
                  so use a sample or copy them from the data.
                </p>
                <div className={styles.vGrid}>
                  {V_FEATURES.map((n) => (
                    <FeatureField key={n} name={n} register={register} error={featureError(n)} />
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.threshold}>
              <div className={styles.thresholdHead}>
                <label htmlFor="threshold" className={styles.label}>
                  Threshold
                </label>
                <output htmlFor="threshold" className={`${styles.thresholdValue} num`}>
                  {formatThreshold(threshold)}
                </output>
              </div>
              <input
                id="threshold"
                type="range"
                min={0}
                max={1}
                step={0.01}
                className={styles.slider}
                aria-describedby="threshold-help"
                {...register('threshold', { valueAsNumber: true })}
              />
              <p id="threshold-help" className={styles.muted}>
                Transactions at or above this probability are marked as fraud.
              </p>
              {errors.threshold?.message && (
                <span className={styles.error}>{errors.threshold.message}</span>
              )}
            </div>

            {alert && (
              <p className={styles.alert} role="alert">
                {alert}
              </p>
            )}

            <Button
              type="submit"
              className={styles.submit}
              disabled={busy}
              icon={<FlaskConical size={18} aria-hidden="true" />}
            >
              {busy ? 'Checking…' : 'Check transaction'}
            </Button>
          </form>
        </Card>

        <ResultCard pending={predict.isPending} result={predict.data} />
      </div>
    </>
  )
}

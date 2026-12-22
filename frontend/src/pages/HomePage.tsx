import { ArrowRight, History, LayoutDashboard, ScanSearch } from 'lucide-react'
import { Link } from 'react-router'
import { DecisionBadge, RiskBadge } from '../components/ui/Badge'
import { ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ProbabilityGauge } from '../components/ui/ProbabilityGauge'
import {
  ABOUT,
  EXAMPLE_RESULT,
  FEATURES,
  HOW_IT_WORKS,
  PROJECT_SENTENCE,
  PROJECT_TITLE,
} from '../content/home'
import { explainDecision } from '../lib/explain'
import { formatLatency, formatThreshold } from '../lib/format'
import styles from './HomePage.module.css'

const FEATURE_ICONS = {
  '/check': ScanSearch,
  '/dashboard': LayoutDashboard,
  '/history': History,
} as const

function ExampleResult() {
  const r = EXAMPLE_RESULT
  return (
    <figure className={styles.preview}>
      <Card className={styles.previewCard}>
        <ProbabilityGauge
          probability={r.fraud_probability}
          threshold={r.threshold}
          risk={r.risk_level}
        />
        <div className={styles.badges}>
          <DecisionBadge isFraud={r.is_fraud} />
          <RiskBadge level={r.risk_level} />
        </div>
        <p className={styles.sentence}>{explainDecision(r)}</p>
        <dl className={styles.facts}>
          <div>
            <dt>Threshold</dt>
            <dd className="num">{formatThreshold(r.threshold)}</dd>
          </div>
          <div>
            <dt>Model time</dt>
            <dd className="num">{formatLatency(r.latency_ms)}</dd>
          </div>
        </dl>
      </Card>
      <figcaption className={styles.previewCaption}>
        Example result: the documented fraud sample from the API documentation, not a live check.
      </figcaption>
    </figure>
  )
}

export default function HomePage() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.heroText}>
          <p className={styles.kicker}>Final year project</p>
          <h1 id="home-title" className={styles.title}>
            {PROJECT_TITLE}
          </h1>
          <p className={styles.lead}>{PROJECT_SENTENCE}</p>
          <div className={styles.actions}>
            <ButtonLink to="/dashboard" icon={<LayoutDashboard size={18} aria-hidden="true" />}>
              Open dashboard
            </ButtonLink>
            <ButtonLink
              to="/check"
              variant="grey"
              icon={<ScanSearch size={18} aria-hidden="true" />}
            >
              Try a check
            </ButtonLink>
          </div>
        </div>
        <ExampleResult />
      </section>

      <section className={styles.block} aria-labelledby="how-title">
        <h2 id="how-title" className={styles.h2}>
          How it works
        </h2>
        <ol className={styles.steps}>
          {HOW_IT_WORKS.map((s, i) => (
            <li key={s.title} className={styles.step}>
              <span className={`${styles.stepNumber} num`} aria-hidden="true">
                {i + 1}
              </span>
              <h3 className={styles.h3}>{s.title}</h3>
              <p className={styles.muted}>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.block} aria-labelledby="features-title">
        <h2 id="features-title" className={styles.h2}>
          What you can do
        </h2>
        <ul className={styles.features}>
          {FEATURES.map((f) => {
            const Icon = FEATURE_ICONS[f.to]
            return (
              <li key={f.title}>
                <Card className={styles.feature}>
                  <span className={styles.featureIcon} aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <h3 className={styles.h3}>{f.title}</h3>
                  <p className={styles.muted}>{f.text}</p>
                  <Link to={f.to} className={styles.featureLink}>
                    {f.link}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </Card>
              </li>
            )
          })}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="about-title">
        <h2 id="about-title" className={styles.h2}>
          About
        </h2>
        <Card>
          <p>
            This website presents the final year project described in the{' '}
            <Link to="/docs">Software Requirements Specification</Link>. The{' '}
            <Link to="/docs?tab=status">project status</Link> page lists what the current version
            does and what is future work.
          </p>
          <dl className={styles.about}>
            <div>
              <dt>Author</dt>
              <dd>{ABOUT.author}</dd>
            </div>
            <div>
              <dt>Supervisor</dt>
              <dd>{ABOUT.supervisor}</dd>
            </div>
            <div>
              <dt>Session</dt>
              <dd>{ABOUT.session}</dd>
            </div>
          </dl>
        </Card>
      </section>

      <footer className={styles.footer}>
        <p>
          {PROJECT_TITLE} · {ABOUT.author}
        </p>
        <nav aria-label="Footer">
          <ul className={styles.footerLinks}>
            <li>
              <Link to="/check">Check</Link>
            </li>
            <li>
              <Link to="/history">History</Link>
            </li>
            <li>
              <Link to="/docs">Documentation</Link>
            </li>
          </ul>
        </nav>
      </footer>
    </>
  )
}

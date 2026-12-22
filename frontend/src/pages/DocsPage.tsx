import { ArrowDown, ArrowRight, List } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { friendlyMessage, isApiError } from '../api/client'
import { useModelInfo } from '../api/hooks'
import { DocSectionView, Rich } from '../components/docs/DocContent'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { PillTabs } from '../components/ui/PillTabs'
import { Skeleton } from '../components/ui/Skeleton'
import { StateMessage } from '../components/ui/StateMessage'
import { API_SECTIONS } from '../content/api'
import { SRS_SECTIONS } from '../content/srs'
import { BUILT_DIAGRAM, BUILT_DIAGRAM_BACKEND, STATUS_INTRO, STATUS_ROWS } from '../content/status'
import type { DocSection } from '../content/types'
import { DOCS_TABS, describeLayer, parseDocsTab, type DocsTab } from '../lib/docs'
import { formatThreshold } from '../lib/format'
import styles from './DocsPage.module.css'

const MODEL_SECTION: DocSection = {
  id: 'status-model',
  title: 'Model details',
  level: 1,
  blocks: [],
}
const PLAN_SECTION: DocSection = {
  id: 'status-plan',
  title: 'Planned in the SRS and current version',
  level: 1,
  blocks: [],
}

const MENU: Record<DocsTab, DocSection[]> = {
  srs: SRS_SECTIONS,
  api: API_SECTIONS,
  status: [STATUS_INTRO, MODEL_SECTION, PLAN_SECTION],
}

/* ------------------------------ side menu ------------------------------ */

function SectionMenu({ sections }: { sections: DocSection[] }) {
  // On small screens the menu folds away behind a button.
  const [open, setOpen] = useState(false)
  return (
    <nav className={styles.menu} aria-label="Sections">
      <button
        type="button"
        className={styles.menuToggle}
        aria-expanded={open}
        aria-controls="docs-section-list"
        onClick={() => setOpen((o) => !o)}
      >
        <List size={18} aria-hidden="true" />
        Sections
      </button>
      <ol
        id="docs-section-list"
        className={open ? `${styles.menuList} ${styles.menuOpen}` : styles.menuList}
      >
        {sections.map((s) => (
          <li key={s.id} className={s.level === 2 ? styles.menuSub : undefined}>
            <a href={`#${s.id}`} className={styles.menuLink} onClick={() => setOpen(false)}>
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

/* ---------------------------- project status ---------------------------- */

function BuiltDiagram() {
  return (
    <figure className={styles.built}>
      <ol className={styles.builtRow} aria-label="Request path">
        {BUILT_DIAGRAM.map((box, i) => (
          <li key={box.title} className={styles.builtItem}>
            <div className={i === BUILT_DIAGRAM.length - 1 ? styles.boxHighlight : styles.box}>
              <p className={styles.boxTitle}>{box.title}</p>
              <p className={styles.boxText}>{box.detail}</p>
            </div>
            {i < BUILT_DIAGRAM.length - 1 && (
              <ArrowRight className={styles.arrow} size={20} aria-hidden="true" />
            )}
          </li>
        ))}
      </ol>
      <ArrowDown className={styles.arrowDown} size={20} aria-hidden="true" />
      <ul className={styles.builtBackend} aria-label="Used by the FastAPI backend">
        {BUILT_DIAGRAM_BACKEND.map((box) => (
          <li key={box.title} className={styles.box}>
            <p className={styles.boxTitle}>{box.title}</p>
            <p className={styles.boxText}>{box.detail}</p>
          </li>
        ))}
      </ul>
      <figcaption className={styles.builtCaption}>
        What runs in the current version, all on one computer.
      </figcaption>
    </figure>
  )
}

function ModelDetails() {
  const q = useModelInfo()

  if (q.isError) {
    const offline = isApiError(q.error) && q.error.kind === 'network'
    return (
      <Card>
        <StateMessage
          kind={offline ? 'offline' : 'error'}
          title={offline ? 'Backend is offline' : 'Could not load the model details'}
          text={
            offline
              ? 'Model details come from the backend. Start it, then try again.'
              : friendlyMessage(q.error)
          }
          action={
            <Button variant="grey" onClick={() => void q.refetch()}>
              Try again
            </Button>
          }
        />
      </Card>
    )
  }

  if (!q.data) {
    return (
      <Card busy>
        <Skeleton height={24} width="40%" />
        <Skeleton height={120} />
      </Card>
    )
  }

  const m = q.data
  return (
    <Card>
      <dl className={styles.modelFacts}>
        <div>
          <dt>Version</dt>
          <dd>{m.model_version}</dd>
        </div>
        <div>
          <dt>Framework</dt>
          <dd>{m.framework}</dd>
        </div>
        <div>
          <dt>Inputs</dt>
          <dd className="num">{m.n_features}</dd>
        </div>
        <div>
          <dt>Default threshold</dt>
          <dd className="num">{formatThreshold(m.default_threshold)}</dd>
        </div>
        <div>
          <dt>ROC-AUC (training)</dt>
          <dd className="num">{m.trained_metrics.roc_auc ?? '—'}</dd>
        </div>
        <div>
          <dt>PR-AUC (training)</dt>
          <dd className="num">{m.trained_metrics.pr_auc ?? '—'}</dd>
        </div>
      </dl>

      <div className={styles.modelColumns}>
        <div>
          <h4 className={styles.modelHeading}>Architecture</h4>
          <ol className={styles.layers}>
            {m.architecture.map((layer, i) => (
              <li key={i}>{describeLayer(layer)}</li>
            ))}
          </ol>
        </div>
        <div>
          <h4 className={styles.modelHeading}>Notes from the backend</h4>
          <ul className={styles.notes}>
            {m.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  )
}

function StatusTab() {
  return (
    <>
      <DocSectionView section={STATUS_INTRO}>
        <BuiltDiagram />
      </DocSectionView>
      <DocSectionView section={MODEL_SECTION}>
        <p className={styles.lead}>Read live from the backend (GET /model/info).</p>
        <ModelDetails />
      </DocSectionView>
      <DocSectionView section={PLAN_SECTION}>
        <p className={styles.lead}>
          Checked against the project files. Items that are not built are marked Future work.
        </p>
        <div className={styles.planCard}>
          <table className={styles.planTable}>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Planned in the SRS</th>
                <th scope="col">Current version</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {STATUS_ROWS.map((r) => (
                <tr key={r.item}>
                  <th scope="row">{r.item}</th>
                  <td>
                    <Rich text={r.planned} />
                  </td>
                  <td>
                    <Rich text={r.current} />
                  </td>
                  <td>
                    <span className={styles.future}>{r.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSectionView>
    </>
  )
}

/* --------------------------------- page --------------------------------- */

export default function DocsPage() {
  const [searchParams] = useSearchParams()
  const tab = parseDocsTab(searchParams)
  const sections = MENU[tab]

  return (
    <>
      <PageHeader
        title="Documentation"
        subtitle="The project's requirements, the backend API and what the current version really does."
      />
      <div className={styles.tabs}>
        <PillTabs
          label="Documentation"
          active={tab}
          items={DOCS_TABS.map((t) => ({
            ...t,
            to: { search: t.id === 'srs' ? '' : `?tab=${t.id}` },
          }))}
        />
      </div>
      <div className={styles.layout}>
        <SectionMenu key={tab} sections={sections} />
        <article className={styles.content}>
          {tab === 'status' ? (
            <StatusTab />
          ) : (
            sections.map((s) => <DocSectionView key={s.id} section={s} />)
          )}
        </article>
      </div>
    </>
  )
}

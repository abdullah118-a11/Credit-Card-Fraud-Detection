import { Maximize2, X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Block, DocSection, ListItem } from '../../content/types'
import styles from './DocContent.module.css'

/** Renders the only inline markup the content uses: **bold**. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  )
}

function Item({ item }: { item: ListItem }) {
  if (typeof item === 'string') {
    return (
      <li>
        <Rich text={item} />
      </li>
    )
  }
  return (
    <li>
      <Rich text={item.text} />
      {item.items.length > 0 && (
        <ul>
          {item.items.map((sub) => (
            <li key={sub}>
              <Rich text={sub} />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

/** A diagram in a white card. Clicking it opens a larger view. */
export function Diagram({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const button = trigger.current
    return () => {
      document.removeEventListener('keydown', onKey)
      button?.focus()
    }
  }, [open])

  return (
    <figure className={styles.figure}>
      <button
        ref={trigger}
        type="button"
        className={styles.figureButton}
        onClick={() => setOpen(true)}
        aria-label={`Enlarge: ${caption}`}
      >
        <img src={src} alt={alt} className={styles.image} loading="lazy" />
        <span className={styles.enlarge} aria-hidden="true">
          <Maximize2 size={16} />
        </span>
      </button>
      <figcaption className={styles.caption}>{caption}</figcaption>

      {open && (
        <div className={styles.overlay} onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={caption}
            className={styles.dialog}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.dialogHeader}>
              <p className={styles.dialogTitle}>{caption}</p>
              <button
                ref={close}
                type="button"
                className={styles.close}
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <img src={src} alt={alt} className={styles.large} />
          </div>
        </div>
      )}
    </figure>
  )
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'p':
      return (
        <p className={styles.p}>
          <Rich text={block.text} />
        </p>
      )
    case 'h':
      return (
        <h4 className={styles.h}>
          <Rich text={block.text} />
        </h4>
      )
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul'
      return (
        <List className={styles.list}>
          {block.items.map((item, i) => (
            <Item key={i} item={item} />
          ))}
        </List>
      )
    }
    case 'table':
      return (
        <div className={styles.tableCard}>
          <table className={styles.table}>
            {block.caption && <caption className={styles.tableCaption}>{block.caption}</caption>}
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>
                      <Rich text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'figure':
      return <Diagram src={block.src} alt={block.alt} caption={block.caption} />
    case 'code':
      return (
        <pre className={styles.code}>
          <code>{block.text}</code>
        </pre>
      )
  }
}

/** One section: a heading and its blocks. */
export function DocSectionView({
  section,
  children,
}: {
  section: DocSection
  children?: ReactNode
}) {
  const Heading = section.level === 1 ? 'h2' : 'h3'
  return (
    <section id={section.id} className={styles.section} aria-labelledby={`${section.id}-title`}>
      <Heading id={`${section.id}-title`} className={section.level === 1 ? styles.h2 : styles.h3}>
        {section.title}
      </Heading>
      {section.blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
      {children}
    </section>
  )
}

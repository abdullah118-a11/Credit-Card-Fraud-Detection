/**
 * Content blocks for the /docs page. Text may use **bold** (the only inline markup).
 * The content lives in this folder, separate from the components that render it.
 */
export type ListItem = string | { text: string; items: string[] }

export type Block =
  | { type: 'p'; text: string }
  /** A small heading inside a section. */
  | { type: 'h'; text: string }
  | { type: 'list'; ordered?: boolean; items: ListItem[] }
  | { type: 'table'; caption?: string; head: string[]; rows: string[][] }
  | { type: 'figure'; src: string; alt: string; caption: string }
  | { type: 'code'; text: string }

export interface DocSection {
  id: string
  title: string
  /** 1 = main section, 2 = subsection (indented in the side menu). */
  level: 1 | 2
  blocks: Block[]
}

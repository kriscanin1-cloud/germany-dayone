// Glossary: German words the person will meet. Pure helpers for search, grouping and the task card chips.
import { SHOW_DRAFTS } from './content'
import type { Task, Term } from './types'

/**
 * src/content/glossary.de.json: { "terms": Term[] }. Read through a glob so the app still builds
 * while the file does not exist yet; then the glossary is empty and its entries are hidden.
 */
const files = import.meta.glob<{ terms: Term[] }>('../content/glossary.de.json', { eager: true, import: 'default' })
const allTerms: Term[] = Object.values(files).flatMap((f) => f.terms ?? [])

/** Terms shown in the app: drafts only where drafts are shown. */
export const glossary: Term[] = visibleTerms(allTerms, SHOW_DRAFTS)

export function visibleTerms(terms: Term[], showDrafts: boolean): Term[] {
  return terms.filter((x) => showDrafts || x.status === 'verified')
}

/** Lower case, ß → ss, accents dropped: 'Kündigung' → 'kundigung'. */
export function fold(s: string): string {
  return s.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '')
}

/** The way German is typed without umlauts: 'Kündigung' → 'kuendigung'. */
export function spelledOut(s: string): string {
  return fold(s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue'))
}

/** Case- and umlaut-insensitive search in term, short and explain. An empty query returns all terms. */
export function searchTerms(terms: Term[], query: string): Term[] {
  const q = fold(query.trim())
  if (!q) return terms
  return terms.filter((x) => {
    const text = [x.term, x.short.en, x.explain.en].join('\n')
    return fold(text).includes(q) || spelledOut(text).includes(q)
  })
}

export interface LetterGroup {
  letter: string
  terms: Term[]
}

/** Alphabetical, with one group per first letter; Ä counts as A. Words that start with no letter go under '#'. */
export function groupByLetter(terms: Term[]): LetterGroup[] {
  const sorted = [...terms].sort((a, b) => fold(a.term).localeCompare(fold(b.term), 'de') || a.term.localeCompare(b.term, 'de'))
  const groups: LetterGroup[] = []
  for (const x of sorted) {
    const first = fold(x.term).charAt(0).toUpperCase()
    const letter = /^[A-Z]$/.test(first) ? first : '#'
    const last = groups.at(-1)
    if (last?.letter === letter) last.terms.push(x)
    else groups.push({ letter, terms: [x] })
  }
  return groups
}

/** The oldest lastVerified, for "Checked on …" under the list. */
export function oldestChecked(terms: Term[]): string | undefined {
  return terms.map((x) => x.lastVerified).sort()[0]
}

/** Terms for the "Words to know" chips, in the card's order; ids not in the glossary are skipped. */
export function termsFor(task: Task, terms: Term[]): Term[] {
  const byId = new Map(terms.map((x) => [x.id, x]))
  return [...new Set(task.terms ?? [])].flatMap((id) => byId.get(id) ?? [])
}

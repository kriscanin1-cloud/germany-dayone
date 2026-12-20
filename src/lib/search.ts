// Search over text the app already has. No server, no library, nothing is sent anywhere.
// Pure functions: a document is a title plus weighted text fields; every word of the query must be found.
import { fold, spelledOut } from './text'

/** Weights: a hit in the title counts most, then a short description, then the long text. */
export const W = { title: 10, short: 4, body: 1 } as const
/** Shortest word that may be matched across a space (shorter ones would match too much). */
const COMPOUND_MIN = 7

export interface SearchDoc<K extends string = string> {
  kind: K
  id: string
  title: string
  /** e.g. the one-line summary shown under the title in the results */
  snippet?: string
  fields: { text: string; weight: number }[]
}

interface Indexed<D extends SearchDoc> {
  doc: D
  fields: { plain: string; spelled: string; squashed: string; weight: number; title: boolean }[]
}

export type Index<D extends SearchDoc = SearchDoc> = Indexed<D>[]

export interface Hit<D extends SearchDoc = SearchDoc> {
  doc: D
  score: number
}

/** Fold every field once (twice: plain and the way German is typed without umlauts). The title is always a field. */
export function buildIndex<D extends SearchDoc>(docs: D[]): Index<D> {
  return docs.map((doc) => ({
    doc,
    fields: [{ text: doc.title, weight: W.title, title: true }, ...doc.fields.map((f) => ({ ...f, title: false }))].map((f) => ({
      plain: fold(f.text),
      spelled: spelledOut(f.text),
      squashed: fold(f.text).replace(/[^\p{L}\p{N}]+/gu, ''),
      weight: f.weight,
      title: f.title,
    })),
  }))
}

/** The words of a query, folded; empty when there is nothing to look for. */
export function tokens(query: string): string[] {
  return fold(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}

/** A word that starts a word (not just sits inside one) scores a little more. */
function startsWord(text: string, token: string): boolean {
  const i = text.indexOf(token)
  if (i < 0) return false
  if (i === 0) return true
  for (let at = i; at >= 0; at = text.indexOf(token, at + 1)) if (at === 0 || /[^\p{L}\p{N}]/u.test(text[at - 1])) return true
  return false
}

/**
 * Documents that contain every word of the query, best first (equal scores keep the order of the index).
 * Case, accents and umlauts are ignored: 'kundigung' and 'kuendigung' both find 'Kündigung'. No query → no hits.
 */
export function runSearch<D extends SearchDoc>(index: Index<D>, query: string): Hit<D>[] {
  const words = tokens(query)
  if (words.length === 0) return []
  const hits: Hit<D>[] = []
  for (const { doc, fields } of index) {
    let total = 0
    for (const word of words) {
      let best = 0
      for (const f of fields) {
        const inPlain = f.plain.includes(word)
        if (inPlain || f.spelled.includes(word)) {
          const bonus = startsWord(inPlain ? f.plain : f.spelled, word) ? 1.5 : 1
          best = Math.max(best, f.weight * bonus)
        } else if (word.length >= COMPOUND_MIN && f.squashed.includes(word)) {
          // German writes 'Semesterticket' where the text says 'semester ticket': a long word may span a space
          best = Math.max(best, f.weight * 0.5)
        }
      }
      if (best === 0) {
        total = 0
        break
      }
      total += best
    }
    if (total > 0) hits.push({ doc, score: total })
  }
  // stable: Array.prototype.sort keeps the index order for equal scores
  return hits.sort((a, b) => b.score - a.score)
}

/** Ids of the documents found, for filtering a list the screen already has. */
export function matchingIds<D extends SearchDoc>(index: Index<D>, query: string): Set<string> {
  return new Set(runSearch(index, query).map((h) => h.doc.id))
}

/** For analytics: how many results, never what was typed. */
export function hitsBucket(n: number): '0' | '1-5' | '6+' {
  return n === 0 ? '0' : n <= 5 ? '1-5' : '6+'
}

/** Keys that hold ids, dates, links or settings, not text a person would look for. */
const NOT_TEXT = new Set([
  'url', 'sources', 'id', 'lastVerified', 'status', 'appliesTo', 'deadline', 'dependsOn', 'next', 'terms', 'tasks', 'seeAlso',
  'category', 'block', 'volatility', 'reviewBy', 'criterion', 'asOf', 'official', 'sponsored',
])

/** All text of a content object (the English strings), for the long-text field. */
export function textsOf(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((v) => textsOf(v, out))
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) if (!NOT_TEXT.has(k)) textsOf(v, out)
  return out
}

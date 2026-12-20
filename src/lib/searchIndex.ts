// What the app-wide search looks through: task cards, benefits and German words, plus the ideas in Discover.
import { scenario, SHOW_DRAFTS } from './content'
import { applies } from './engine'
import { glossary } from './glossary'
import { buildIndex, runSearch, textsOf, W, type Index, type SearchDoc } from './search'
import type { Activity } from './activities'
import type { AppliesTo, Profile } from './types'

export type AppKind = 'task' | 'benefit' | 'word'

export interface AppDoc extends SearchDoc<AppKind> {
  /** who it is for; none = everyone */
  rule?: AppliesTo
  /** a second short line, e.g. what a benefit is worth */
  hint?: string
}

const shown = (x: { status: string }) => SHOW_DRAFTS || x.status === 'verified'

function taskDocs(): AppDoc[] {
  const words = new Map(glossary.map((w) => [w.id, w.term]))
  return scenario.tasks.filter(shown).map((x) => ({
    kind: 'task' as const,
    id: x.id,
    title: x.title.en,
    snippet: x.summary.en,
    rule: x.appliesTo,
    fields: [
      // the German words the card is about: 'Anmeldung' finds the card that explains it
      { text: (x.terms ?? []).map((id) => words.get(id) ?? '').join(' '), weight: W.short },
      { text: x.summary.en, weight: W.short },
      { text: textsOf(x).join('\n'), weight: W.body },
    ],
  }))
}

function benefitDocs(): AppDoc[] {
  return scenario.entitlements.filter(shown).map((x) => ({
    kind: 'benefit' as const,
    id: x.id,
    title: x.title.en,
    snippet: x.who.en,
    hint: x.valueHint.en,
    rule: x.appliesTo,
    fields: [
      { text: `${x.valueHint.en} ${x.law ?? ''}`, weight: W.short },
      { text: x.who.en, weight: W.short },
      { text: textsOf(x).join('\n'), weight: W.body },
    ],
  }))
}

function wordDocs(): AppDoc[] {
  return glossary.map((x) => ({
    kind: 'word' as const,
    id: x.id,
    title: x.term,
    snippet: x.short.en,
    fields: [
      { text: x.short.en, weight: W.short },
      { text: x.explain.en, weight: W.body },
    ],
  }))
}

let all: Index<AppDoc> | null = null
let tasks: Index<AppDoc> | null = null

/** Built on first use and kept: the content does not change while the app is open. */
export function appIndex(): Index<AppDoc> {
  return (all ??= buildIndex([...taskDocs(), ...benefitDocs(), ...wordDocs()]))
}

/** Task cards only, for the filter above the plan. */
export function taskIndex(): Index<AppDoc> {
  return (tasks ??= appIndex().filter((x) => x.doc.kind === 'task'))
}

export interface AppHit {
  doc: AppDoc
  score: number
  /** applies to this person (words always do) */
  mine: boolean
}

/** Best first. `mine` says whether the card or benefit is meant for the person's situation. */
export function searchApp(query: string, profile: Profile): AppHit[] {
  return runSearch(appIndex(), query).map((h) => ({ ...h, mine: !h.doc.rule || applies(h.doc.rule, profile) }))
}

export type IdeaDoc = SearchDoc<'idea'>

/** Discover ideas as searchable documents (the list the person can see: their place, season, taste). */
export function ideaIndex(list: Activity[]): Index<IdeaDoc> {
  return buildIndex<IdeaDoc>(
    list.map((a) => ({
      kind: 'idea' as const,
      id: a.id,
      title: a.title.en,
      snippet: a.body.en,
      fields: [
        { text: a.body.en, weight: W.short },
        { text: a.alt?.en ?? '', weight: W.body },
      ],
    })),
  )
}

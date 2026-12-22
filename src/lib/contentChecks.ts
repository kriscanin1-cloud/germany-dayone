// Integrity checks for content files. Pure functions: each returns a list of problems, empty = fine.
// Every problem names the file and the id, so it can go back to the author of the content.
// Used by content.test.ts (real content) and contentChecks.test.ts (seeded errors, to prove the checks catch them).
import questionnaire from '../content/questionnaire.json'
import { dueDate, orderTasks, planTasks } from './engine'
import { KINDS, type Taxonomy } from './taxonomy'
import type { AppliesTo, ContentDates, Entitlement, Milestone, Profile, RegionalWord, Task, Term } from './types'

export interface Located<T> {
  /** path shown in messages, e.g. 'src/content/tasks/b01-arrival.json' */
  file: string
  item: T
}

export interface ContentSet {
  tasks: Located<Task>[]
  entitlements: Located<Entitlement>[]
  milestones: Located<Milestone>[]
  terms: Located<Term>[]
  words: Located<RegionalWord>[]
}

export const NEW_TASKS_DIR = 'src/content/tasks/'

/** Content blocks that every persona must see at least one card from (once the block has cards). */
export const BLOCKS = ['B01', 'B02', 'B04', 'B06', 'B07', 'B08'] as const

export interface Persona {
  name: string
  profile: Profile
}

const arrival = '2026-10-01'
/** P1–P7. P8–P9 are postponed by the owner. All arrive on the same day so due dates compare. */
export const PERSONAS: Persona[] = [
  { name: 'P1 non-EU student', profile: { purpose: 'study', eu: false, citizenship: 'other', status: 'national_visa', state: 'DE-BE', cityId: 'berlin', arrival } },
  { name: 'P2 EU student', profile: { purpose: 'study', eu: true, citizenship: 'eu', state: 'DE-BY', cityId: 'muenchen', arrival } },
  { name: 'P3 non-EU professional', profile: { purpose: 'work', eu: false, citizenship: 'other', status: 'national_visa', state: 'DE-NW', cityId: 'koeln', arrival } },
  { name: 'P4 Opportunity Card', profile: { purpose: 'chancenkarte', eu: false, citizenship: 'other', status: 'chancenkarte', state: 'DE-SN', cityId: 'leipzig', arrival } },
  { name: 'P5 EU worker', profile: { purpose: 'work', eu: true, citizenship: 'eu', state: 'DE-NW', cityId: 'duesseldorf', arrival } },
  { name: 'P6 family', profile: { purpose: 'family', eu: false, citizenship: 'other', status: 'national_visa', household: 'children', state: 'DE-BY', cityId: 'muenchen', arrival } },
  { name: 'P7 training or exchange', profile: { purpose: 'training', eu: false, citizenship: 'other', status: 'national_visa', state: 'DE-SN', cityId: 'leipzig', arrival } },
]

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const where = (l: Located<{ id: string }>) => `${l.file} · ${l.item.id}`

/** 1. ids are unique among tasks (old and new), among terms and among regional words */
export function duplicateIds(c: ContentSet): string[] {
  const out: string[] = []
  const scan = (kind: string, list: Located<{ id: string }>[]) => {
    const seen = new Map<string, string>()
    for (const l of list) {
      const first = seen.get(l.item.id)
      if (first) out.push(`${where(l)}: duplicate ${kind} id (also in ${first})`)
      else seen.set(l.item.id, l.file)
    }
  }
  scan('task', c.tasks)
  scan('term', c.terms)
  scan('regional word', c.words)
  return out
}

/** 2. dependsOn, next and terms point to existing ids; seeAlso and tasks in terms too */
export function brokenReferences(c: ContentSet): string[] {
  const out: string[] = []
  const taskIds = new Set(c.tasks.map((l) => l.item.id))
  const termIds = new Set(c.terms.map((l) => l.item.id))
  for (const l of c.tasks) {
    for (const id of l.item.dependsOn) if (!taskIds.has(id)) out.push(`${where(l)}: dependsOn "${id}" does not exist`)
    for (const id of l.item.next ?? []) if (!taskIds.has(id)) out.push(`${where(l)}: next "${id}" does not exist`)
    for (const id of l.item.terms ?? []) if (!termIds.has(id)) out.push(`${where(l)}: terms "${id}" is not in the glossary`)
  }
  for (const l of c.terms) {
    for (const id of l.item.seeAlso ?? []) if (!termIds.has(id)) out.push(`${where(l)}: seeAlso "${id}" is not in the glossary`)
    for (const id of l.item.tasks ?? []) if (!taskIds.has(id)) out.push(`${where(l)}: tasks "${id}" does not exist`)
  }
  return out
}

/** 3. no cycles in dependsOn */
export function dependencyCycles(c: ContentSet): string[] {
  try {
    orderTasks(c.tasks.map((l) => l.item))
    return []
  } catch (e) {
    const id = /"([^"]+)"/.exec(e instanceof Error ? e.message : '')?.[1]
    const l = c.tasks.find((x) => x.item.id === id)
    return [`${l ? where(l) : id}: dependency cycle`]
  }
}

/** 4. a dependency is never due after the card that needs it, for every persona */
export function lateDependencies(c: ContentSet, personas: Persona[] = PERSONAS): string[] {
  const byId = new Map(c.tasks.map((l) => [l.item.id, l]))
  const who = new Map<string, string[]>()
  for (const { name, profile } of personas)
    for (const l of c.tasks)
      for (const dep of l.item.dependsOn) {
        const d = byId.get(dep)
        if (!d || dueDate(d.item, profile).getTime() <= dueDate(l.item, profile).getTime()) continue
        const key = `${where(l)}: depends on "${dep}" (${d.file}), which is due later`
        who.set(key, [...(who.get(key) ?? []), name])
      }
  return [...who].map(([msg, names]) => `${msg} — ${names.join(', ')}`)
}

function nested(rule: AppliesTo): AppliesTo[] {
  return [rule, ...(rule.anyOf ?? []).flatMap(nested)]
}

/** 5. appliesTo.cities are ids from places.de.json, appliesTo.states are the 16 state codes */
export function unknownPlaces(c: ContentSet, cityIds: Set<string>, stateCodes: Set<string>): string[] {
  const out: string[] = []
  const rules: Located<{ id: string; appliesTo: AppliesTo }>[] = [...c.tasks, ...c.entitlements, ...c.milestones]
  for (const l of rules)
    for (const r of nested(l.item.appliesTo)) {
      for (const city of r.cities ?? []) if (!cityIds.has(city)) out.push(`${where(l)}: appliesTo.cities has unknown city "${city}"`)
      for (const st of r.states ?? []) if (!stateCodes.has(st)) out.push(`${where(l)}: appliesTo.states has unknown state "${st}"`)
    }
  for (const l of c.words) {
    for (const city of l.item.cities ?? []) if (!cityIds.has(city)) out.push(`${where(l)}: cities has unknown city "${city}"`)
    for (const st of l.item.states ?? []) if (!stateCodes.has(st)) out.push(`${where(l)}: states has unknown state "${st}"`)
  }
  return out
}

/** 6. verified items: lastVerified is a date not in the future; sources is not empty and every source is https */
export function verifiedProblems(c: ContentSet, today: string): string[] {
  const out: string[] = []
  const all: Located<{ id: string; status: string; lastVerified: string; sources?: string[] }>[] = [
    ...c.tasks, ...c.entitlements, ...c.milestones, ...c.terms, ...c.words,
  ]
  for (const l of all) {
    if (l.item.status !== 'verified') continue
    if (!ISO_DATE.test(l.item.lastVerified ?? '')) out.push(`${where(l)}: verified, but lastVerified is not YYYY-MM-DD ("${l.item.lastVerified ?? ''}")`)
    else if (l.item.lastVerified > today) out.push(`${where(l)}: lastVerified ${l.item.lastVerified} is in the future`)
    if (!l.item.sources?.length) out.push(`${where(l)}: verified, but sources is empty`)
    for (const s of l.item.sources ?? []) if (!s.startsWith('https://')) out.push(`${where(l)}: source is not https: ${s}`)
  }
  return out
}

/** 7. every card has title, summary, why and a step; links and choice urls are https */
export function cardProblems(c: ContentSet): string[] {
  const out: string[] = []
  for (const l of c.tasks) {
    const t = l.item
    for (const f of ['title', 'summary', 'why'] as const) if (!t[f]?.en?.trim()) out.push(`${where(l)}: ${f} is empty`)
    if (!t.steps?.some((s) => s.en?.trim())) out.push(`${where(l)}: no steps`)
    for (const k of t.links ?? []) if (!k.url?.startsWith('https://')) out.push(`${where(l)}: link is not https: ${k.url}`)
    for (const i of t.choices?.items ?? []) if (!i.url?.startsWith('https://')) out.push(`${where(l)}: choice "${i.name}" url is not https: ${i.url}`)
  }
  return out
}

/** 8. verdicts: item matches an item name, criterion is in criteria, and a verdict needs asOf */
export function choiceProblems(c: ContentSet): string[] {
  const out: string[] = []
  for (const l of c.tasks) {
    const ch = l.item.choices
    if (!ch?.verdicts?.length) continue
    const names = new Set(ch.items.map((i) => i.name))
    const criteria = new Set((ch.criteria ?? []).map((k) => k.id))
    for (const v of ch.verdicts) {
      if (!names.has(v.item)) out.push(`${where(l)}: verdict item "${v.item}" is not the name of any choice`)
      if (!criteria.has(v.criterion)) out.push(`${where(l)}: verdict criterion "${v.criterion}" is not in criteria`)
    }
    if (!ch.asOf) out.push(`${where(l)}: has verdicts but no asOf date`)
  }
  return out
}

/** 9. volatility "high" needs reviewBy; reviewBy and asOf are dates. (Whether reviewBy has passed is `npm run content:stale`.) */
export function reviewProblems(c: ContentSet): string[] {
  const out: string[] = []
  for (const l of c.tasks) {
    const { volatility, reviewBy } = l.item
    if (volatility === 'high' && !reviewBy) out.push(`${where(l)}: volatility is high but reviewBy is missing`)
    if (reviewBy && !ISO_DATE.test(reviewBy)) out.push(`${where(l)}: reviewBy is not YYYY-MM-DD ("${reviewBy}")`)
    const asOf = l.item.choices?.asOf
    if (asOf && !ISO_DATE.test(asOf)) out.push(`${where(l)}: choices.asOf is not YYYY-MM-DD ("${asOf}")`)
  }
  return out
}

/** 13. updatedOn is a date, not in the future and not after lastVerified; changeNote needs updatedOn; on benefits, milestones, terms and words reviewBy and volatility are valid too (cards: check 9) */
export function freshnessProblems(c: ContentSet, today: string): string[] {
  const out: string[] = []
  const all: Located<{ id: string; lastVerified: string } & ContentDates>[] = [
    ...c.tasks, ...c.entitlements, ...c.milestones, ...c.terms, ...c.words,
  ]
  for (const l of all) {
    const { updatedOn, changeNote, reviewBy, volatility, lastVerified } = l.item
    if (updatedOn !== undefined) {
      if (!ISO_DATE.test(updatedOn)) out.push(`${where(l)}: updatedOn is not YYYY-MM-DD ("${updatedOn}")`)
      else {
        if (updatedOn > today) out.push(`${where(l)}: updatedOn ${updatedOn} is in the future`)
        if (ISO_DATE.test(lastVerified ?? '') && updatedOn > lastVerified) out.push(`${where(l)}: updatedOn ${updatedOn} is after lastVerified ${lastVerified} (a change must be checked the same day)`)
      }
    }
    if (changeNote && updatedOn === undefined) out.push(`${where(l)}: changeNote without updatedOn`)
    if (changeNote !== undefined && !changeNote.en?.trim()) out.push(`${where(l)}: changeNote is empty`)
    // cards get these two checks in check 9
    if (c.tasks.includes(l as Located<Task>)) continue
    if (volatility === 'high' && !reviewBy) out.push(`${where(l)}: volatility is high but reviewBy is missing`)
    if (reviewBy && !ISO_DATE.test(reviewBy)) out.push(`${where(l)}: reviewBy is not YYYY-MM-DD ("${reviewBy}")`)
  }
  return out
}

function usesMatch(rule: AppliesTo): boolean {
  return Boolean(rule.match) || (rule.anyOf ?? []).some(usesMatch)
}

/** 14. an essential card is verified and is never hidden by an answer (`match`), only by legal facts */
export function essentialProblems(c: ContentSet): string[] {
  const out: string[] = []
  for (const l of c.tasks) {
    const { essential, status, appliesTo } = l.item
    if (essential === undefined) continue
    if (typeof essential !== 'boolean') out.push(`${where(l)}: essential must be true or false`)
    if (essential !== true) continue
    if (status !== 'verified') out.push(`${where(l)}: essential, but not verified (a draft is never a must-see)`)
    if (usesMatch(appliesTo)) out.push(`${where(l)}: essential, but appliesTo uses match: an answer about household, housing or driving could hide it`)
  }
  return out
}

/** question id for each answer that may park a card */
const PARK_QUESTIONS: Record<string, string> = {
  household: 'household', housing: 'housing', drives: 'drives', contract: 'contract', degree: 'degree', studyStage: 'study_stage', admission: 'admission',
  familyWho: 'family_who', childAges: 'children_ages', trainingKind: 'training_kind',
}

/** 15. parkWhen / parkUnless name real answers and real options, and never sit on an essential card */
export function parkProblems(c: ContentSet): string[] {
  const out: string[] = []
  for (const l of c.tasks) {
    const { essential } = l.item
    for (const key of ['parkWhen', 'parkUnless'] as const) {
      const rule = l.item[key]
      if (rule === undefined) continue
      if (essential === true) out.push(`${where(l)}: ${key} on an essential card (a key step is never parked)`)
      for (const [field, values] of Object.entries(rule)) {
        const qid = PARK_QUESTIONS[field]
        const q = questionnaire.questions.find((x) => x.id === qid)
        if (!q) {
          out.push(`${where(l)}: ${key} field "${field}" is not an answer we ask`)
          continue
        }
        if (!Array.isArray(values) || values.length === 0) out.push(`${where(l)}: ${key}.${field} needs at least one option`)
        for (const v of Array.isArray(values) ? values : []) {
          if (!(q as { options?: { id: string }[] }).options?.some((o) => o.id === v)) out.push(`${where(l)}: ${key}.${field} has "${v}", which is not an option of ${qid}`)
        }
      }
    }
  }
  return out
}

const planIds = (c: ContentSet, p: Profile, today: Date) =>
  planTasks(c.tasks.map((l) => l.item), p, [], { today, showDrafts: true })

/** 10. every card from the new files is in the plan of at least one persona */
export function invisibleCards(c: ContentSet, today: Date, personas: Persona[] = PERSONAS): string[] {
  const seen = new Set(personas.flatMap(({ profile }) => planIds(c, profile, today).map((x) => x.task.id)))
  return c.tasks
    .filter((l) => l.file.startsWith(NEW_TASKS_DIR) && !seen.has(l.item.id))
    .map((l) => `${where(l)}: no persona sees this card (check appliesTo)`)
}

/** 11. every persona sees at least one card from each block that has cards */
export function blockCoverage(c: ContentSet, today: Date, personas: Persona[] = PERSONAS, blocks: readonly string[] = BLOCKS): string[] {
  const out: string[] = []
  for (const block of blocks) {
    const inBlock = c.tasks.filter((l) => l.item.block === block)
    if (!inBlock.length) continue
    const files = [...new Set(inBlock.map((l) => l.file))].join(', ')
    for (const { name, profile } of personas)
      if (!planIds(c, profile, today).some((x) => x.task.block === block)) out.push(`${files} · block ${block}: ${name} sees no card from this block`)
  }
  return out
}

export const TAXONOMY_FILE = 'src/content/taxonomy.json'
/** A topic with fewer cards and benefits than this is not worth a screen. */
export const MIN_TOPIC_ITEMS = 3

/** 12. every card and benefit has a topic from topics.json (cards also a kind), nothing in the taxonomy points at a missing id, no topic is nearly empty */
export function taxonomyProblems(c: ContentSet, topicIds: string[], tax: Taxonomy): string[] {
  const out: string[] = []
  const valid = new Set(topicIds)
  if (valid.size !== topicIds.length) out.push(`src/content/topics.json: duplicate topic id`)
  const used = new Map<string, number>(topicIds.map((id) => [id, 0]))
  const count = (topic: string) => used.set(topic, (used.get(topic) ?? 0) + 1)
  for (const l of c.tasks) {
    const e = tax.tasks[l.item.id]
    if (!e) out.push(`${where(l)}: no topic and kind in ${TAXONOMY_FILE} (tasks)`)
    else {
      if (!valid.has(e.topic)) out.push(`${where(l)}: topic "${e.topic}" is not in topics.json`)
      else count(e.topic)
      if (!KINDS.includes(e.kind)) out.push(`${where(l)}: kind "${e.kind}" is not action or guide`)
    }
  }
  for (const l of c.entitlements) {
    const e = tax.benefits[l.item.id]
    if (!e) out.push(`${where(l)}: no topic in ${TAXONOMY_FILE} (benefits)`)
    else if (!valid.has(e.topic)) out.push(`${where(l)}: topic "${e.topic}" is not in topics.json`)
    else count(e.topic)
  }
  const taskIds = new Set(c.tasks.map((l) => l.item.id))
  const benefitIds = new Set(c.entitlements.map((l) => l.item.id))
  for (const id of Object.keys(tax.tasks)) if (!taskIds.has(id)) out.push(`${TAXONOMY_FILE} · ${id}: no card with this id`)
  for (const id of Object.keys(tax.benefits)) if (!benefitIds.has(id)) out.push(`${TAXONOMY_FILE} · ${id}: no benefit with this id`)
  for (const [topic, n] of used) if (n < MIN_TOPIC_ITEMS) out.push(`src/content/topics.json · ${topic}: only ${n} cards and benefits (at least ${MIN_TOPIC_ITEMS})`)
  return out
}

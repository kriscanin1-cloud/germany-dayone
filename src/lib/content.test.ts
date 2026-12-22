// Integrity of ALL content: first30days.de.json, every file in src/content/tasks/, the glossary and regional words.
// The checks live in contentChecks.ts; here they run on the real files. A failure names the file and the id.
import { describe, expect, it } from 'vitest'
import first30days from '../content/first30days.de.json'
import places from '../content/places.de.json'
import { extraTaskFiles, extraTasks, scenario } from './content'
import {
  blockCoverage, brokenReferences, cardProblems, choiceProblems, dependencyCycles, duplicateIds,
  essentialProblems, freshnessProblems, invisibleCards, lateDependencies, parkProblems, reviewProblems, taxonomyProblems, unknownPlaces, verifiedProblems,
  type ContentSet, type Located,
} from './contentChecks'
import { taxonomy, topics } from './taxonomy'
import type { RegionalWord, Scenario, Term } from './types'

const BASE_FILE = 'src/content/first30days.de.json'
const base = first30days as unknown as Scenario

// Glossary and regional words arrive later; until then the files are missing and these lists are empty.
const glossaryFiles = import.meta.glob<{ terms: Term[] }>('../content/glossary.de.json', { eager: true, import: 'default' })
const regionalFiles = import.meta.glob<{ words: RegionalWord[] }>('../content/regional.de.json', { eager: true, import: 'default' })

const at = <T>(file: string, items: T[] | undefined): Located<T>[] => (items ?? []).map((item) => ({ file, item }))
const fromFiles = <T, F>(files: Record<string, F>, pick: (f: F) => T[] | undefined, name: string): Located<T>[] =>
  Object.entries(files).flatMap(([, f]) => at(name, pick(f)))

const content: ContentSet = {
  tasks: [
    ...at(BASE_FILE, base.tasks),
    ...Object.entries(extraTaskFiles).flatMap(([path, tasks]) => at(path.replace('../content/', 'src/content/'), tasks)),
  ],
  entitlements: at(BASE_FILE, base.entitlements),
  milestones: at(BASE_FILE, base.milestones),
  terms: fromFiles(glossaryFiles, (f) => f.terms, 'src/content/glossary.de.json'),
  words: fromFiles(regionalFiles, (f) => f.words, 'src/content/regional.de.json'),
}

const today = new Date()
const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

describe('content loading', () => {
  it('cards from src/content/tasks/ follow the ones in first30days.de.json, nothing lost', () => {
    expect(scenario.tasks).toHaveLength(base.tasks.length + extraTasks.length)
    expect(scenario.tasks.slice(0, base.tasks.length).map((t) => t.id)).toEqual(base.tasks.map((t) => t.id))
    expect(scenario.entitlements).toHaveLength(base.entitlements.length)
    expect(scenario.milestones).toHaveLength(base.milestones.length)
  })
})

describe('content checks (all files)', () => {
  it('1. ids are unique', () => expect(duplicateIds(content)).toEqual([]))
  it('2. dependsOn, next, terms, seeAlso and tasks point to existing ids', () => expect(brokenReferences(content)).toEqual([]))
  it('3. there are no cycles in dependsOn', () => expect(dependencyCycles(content)).toEqual([]))
  it('4. a dependency is never due after the card that needs it (all personas)', () => expect(lateDependencies(content)).toEqual([]))
  it('5. appliesTo cities and states exist in places.de.json', () => {
    const cityIds = new Set(places.cities.map((c) => c.id))
    const stateCodes = new Set(places.states.map((s) => s.code))
    expect(stateCodes.size).toBe(16)
    expect(unknownPlaces(content, cityIds, stateCodes)).toEqual([])
  })
  it('6. verified items have a real date, sources, and https sources', () => expect(verifiedProblems(content, todayIso)).toEqual([]))
  it('7. every card has title, summary, why, a step and https links', () => expect(cardProblems(content)).toEqual([]))
  it('8. choice verdicts match items and criteria, and have asOf', () => expect(choiceProblems(content)).toEqual([]))
  it('9. volatile cards have reviewBy, dates are dates', () => expect(reviewProblems(content)).toEqual([]))
  it('10. every card in the new files is visible to some persona', () => expect(invisibleCards(content, today)).toEqual([]))
  it('11. every persona sees a card from each block that has cards', () => expect(blockCoverage(content, today)).toEqual([]))
  it('12. every card and benefit has a topic (cards also a kind)', () =>
    expect(taxonomyProblems(content, topics.map((x) => x.id), taxonomy)).toEqual([]))
  it('13. updatedOn is a real date, not after lastVerified, and changeNote has an updatedOn', () =>
    expect(freshnessProblems(content, todayIso)).toEqual([]))
  it('14. essential cards are verified and not hidden by answers', () => expect(essentialProblems(content)).toEqual([]))
  it('15. parkWhen names real answers and never sits on an essential card', () => expect(parkProblems(content)).toEqual([]))
})

describe('older content integrity', () => {
  it('every milestone has a "when"', () => {
    for (const m of scenario.milestones) expect(m.when.en.length, m.id).toBeGreaterThan(0)
  })

  it('every city maps to one of the 16 states', () => {
    const codes = new Set(places.states.map((x) => x.code))
    expect(codes.size).toBe(16)
    for (const c of places.cities) expect(codes.has(c.state), c.id).toBe(true)
  })
})

describe('task details', () => {
  it('choices have a name, pros, cons and an https link', () => {
    for (const t of scenario.tasks)
      for (const c of t.choices?.items ?? []) {
        expect(c.pros.length, `${t.id}/${c.name}`).toBeGreaterThan(0)
        expect(c.cons.length, `${t.id}/${c.name}`).toBeGreaterThan(0)
        expect(c.url, `${t.id}/${c.name}`).toMatch(/^https:\/\//)
      }
  })
})

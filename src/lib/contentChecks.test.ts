// The checks must catch errors, not only pass on good content: each one gets a seeded mistake here.
import { describe, expect, it } from 'vitest'
import {
  blockCoverage, brokenReferences, cardProblems, choiceProblems, dependencyCycles, duplicateIds,
  essentialProblems, freshnessProblems, invisibleCards, lateDependencies, parkProblems, reviewProblems, taxonomyProblems, unknownPlaces, verifiedProblems,
  type ContentSet, type Located,
} from './contentChecks'
import { parseDate } from './engine'
import type { Taxonomy } from './taxonomy'
import type { Entitlement, RegionalWord, Task, Term } from './types'

const OLD = 'src/content/first30days.de.json'
const NEW = 'src/content/tasks/b01-arrival.json'
const today = parseDate('2026-12-20')

const task = (over: Partial<Task> = {}): Task => ({
  id: 'a', category: 'status', title: { en: 'A' }, summary: { en: 's' }, why: { en: 'w' }, steps: [{ en: 'step' }],
  documents: [], deadline: { offsetDays: 1, hard: false }, dependsOn: [], appliesTo: { purposes: 'all' },
  links: [], lastVerified: '2026-12-01', sources: ['https://example.org/a'], status: 'verified', ...over,
})
const term = (over: Partial<Term> = {}): Term => ({
  id: 'anmeldung', term: 'Anmeldung', short: { en: 'registration' }, explain: { en: 'x' },
  lastVerified: '2026-12-01', sources: ['https://example.org/t'], status: 'verified', ...over,
})
const word = (over: Partial<RegionalWord> = {}): RegionalWord => ({
  id: 'moin', word: 'Moin', kind: 'greeting', meaning: { en: 'hello' }, use: { en: 'any time' },
  lastVerified: '2026-12-01', sources: ['https://example.org/w'], status: 'verified', ...over,
})
const at = <T>(file: string, ...items: T[]): Located<T>[] => items.map((item) => ({ file, item }))
const set = (over: Partial<ContentSet> = {}): ContentSet => ({ tasks: [], entitlements: [], milestones: [], terms: [], words: [], ...over })

describe('a clean set passes every check', () => {
  const c = set({ tasks: at(NEW, task({ block: 'B01', next: [], terms: ['anmeldung'] })), terms: at('g.json', term({ tasks: ['a'] })), words: at('r.json', word()) })
  it('has no problems', () => {
    expect(duplicateIds(c)).toEqual([])
    expect(brokenReferences(c)).toEqual([])
    expect(dependencyCycles(c)).toEqual([])
    expect(lateDependencies(c)).toEqual([])
    expect(unknownPlaces(c, new Set(['berlin']), new Set(['DE-BE']))).toEqual([])
    expect(verifiedProblems(c, '2026-12-20')).toEqual([])
    expect(cardProblems(c)).toEqual([])
    expect(choiceProblems(c)).toEqual([])
    expect(reviewProblems(c)).toEqual([])
    expect(invisibleCards(c, today)).toEqual([])
    expect(blockCoverage(c, today)).toEqual([])
    expect(freshnessProblems(c, '2026-12-20')).toEqual([])
    expect(essentialProblems(c)).toEqual([])
  })
})

describe('1. duplicate ids', () => {
  it('names both files, also between old and new cards, terms and words', () => {
    const c = set({
      tasks: [...at(OLD, task()), ...at(NEW, task())],
      terms: at('g.json', term(), term()),
      words: at('r.json', word(), word()),
    })
    expect(duplicateIds(c)).toEqual([
      `${NEW} · a: duplicate task id (also in ${OLD})`,
      'g.json · anmeldung: duplicate term id (also in g.json)',
      'r.json · moin: duplicate regional word id (also in r.json)',
    ])
  })
})

describe('2. broken references', () => {
  it('finds dependsOn, next, terms, seeAlso and term tasks that point nowhere', () => {
    const c = set({
      tasks: at(NEW, task({ dependsOn: ['x1'], next: ['x2'], terms: ['x3'] })),
      terms: at('g.json', term({ seeAlso: ['x4'], tasks: ['x5'] })),
    })
    expect(brokenReferences(c)).toEqual([
      `${NEW} · a: dependsOn "x1" does not exist`,
      `${NEW} · a: next "x2" does not exist`,
      `${NEW} · a: terms "x3" is not in the glossary`,
      'g.json · anmeldung: seeAlso "x4" is not in the glossary',
      'g.json · anmeldung: tasks "x5" does not exist',
    ])
  })
})

describe('3. cycles', () => {
  it('finds a cycle and names a card in it', () => {
    const c = set({ tasks: at(NEW, task({ id: 'a', dependsOn: ['b'] }), task({ id: 'b', dependsOn: ['a'] })) })
    expect(dependencyCycles(c)).toHaveLength(1)
    expect(dependencyCycles(c)[0]).toMatch(new RegExp(`^${NEW} · [ab]: dependency cycle$`))
  })
})

describe('4. late dependencies', () => {
  it('finds a dependency that is due after the card that needs it', () => {
    const c = set({
      tasks: [
        ...at(OLD, task({ id: 'late', deadline: { offsetDays: 30, hard: false } })),
        ...at(NEW, task({ id: 'early', deadline: { offsetDays: 2, hard: false }, dependsOn: ['late'] })),
      ],
    })
    const out = lateDependencies(c)
    expect(out).toHaveLength(1)
    expect(out[0]).toContain(`${NEW} · early: depends on "late" (${OLD}), which is due later`)
    expect(out[0]).toContain('P1 non-EU student')
    expect(out[0]).toContain('P6 family')
  })
})

describe('5. unknown cities and states', () => {
  it('finds them in appliesTo, inside anyOf, in entitlements and in regional words', () => {
    const c = set({
      tasks: at(NEW, task({ appliesTo: { purposes: 'all', cities: ['atlantis'], anyOf: [{ purposes: 'all', states: ['DE-XX' as never] }] } })),
      words: at('r.json', word({ cities: ['mordor'] })),
    })
    expect(unknownPlaces(c, new Set(['berlin']), new Set(['DE-BE']))).toEqual([
      `${NEW} · a: appliesTo.cities has unknown city "atlantis"`,
      `${NEW} · a: appliesTo.states has unknown state "DE-XX"`,
      'r.json · moin: cities has unknown city "mordor"',
    ])
  })
})

describe('6. verified items', () => {
  it('finds a future date, a bad date, no sources and a non-https source — but ignores drafts', () => {
    const c = set({
      tasks: at(NEW,
        task({ id: 'future', lastVerified: '2027-01-05' }),
        task({ id: 'baddate', lastVerified: '20 Dec' }),
        task({ id: 'nosrc', sources: [] }),
        task({ id: 'http', sources: ['http://example.org'] }),
        task({ id: 'draft', status: 'draft', sources: [] }),
      ),
      terms: at('g.json', term({ sources: [] })),
    })
    expect(verifiedProblems(c, '2026-12-20')).toEqual([
      `${NEW} · future: lastVerified 2027-01-05 is in the future`,
      `${NEW} · baddate: verified, but lastVerified is not YYYY-MM-DD ("20 Dec")`,
      `${NEW} · nosrc: verified, but sources is empty`,
      `${NEW} · http: source is not https: http://example.org`,
      'g.json · anmeldung: verified, but sources is empty',
    ])
  })
})

describe('7. cards', () => {
  it('finds empty texts, no steps and non-https links', () => {
    const c = set({
      tasks: at(NEW,
        task({ id: 'empty', title: { en: ' ' }, why: { en: '' } }),
        task({ id: 'nosteps', steps: [] }),
        task({ id: 'link', links: [{ label: { en: 'x' }, url: 'http://x.org', official: true }] }),
        task({ id: 'choice', choices: { title: { en: 'c' }, items: [{ name: 'N', tag: { en: 't' }, pros: [], cons: [], url: 'ftp://x' }] } }),
      ),
    })
    expect(cardProblems(c)).toEqual([
      `${NEW} · empty: title is empty`,
      `${NEW} · empty: why is empty`,
      `${NEW} · nosteps: no steps`,
      `${NEW} · link: link is not https: http://x.org`,
      `${NEW} · choice: choice "N" url is not https: ftp://x`,
    ])
  })
})

describe('8. verdicts', () => {
  const item = { name: 'Lidl Connect', tag: { en: 't' }, pros: [{ en: 'p' }], cons: [{ en: 'c' }], url: 'https://x.org' }
  it('finds a wrong item name, an unknown criterion and a missing asOf', () => {
    const c = set({
      tasks: at(NEW, task({
        choices: {
          title: { en: 'c' }, items: [item], criteria: [{ id: 'cheapest', label: { en: 'Cheapest' } }],
          verdicts: [{ criterion: 'cheapest', item: 'Lidl', why: { en: 'w' } }, { criterion: 'easiest', item: 'Lidl Connect', why: { en: 'w' } }],
        },
      })),
    })
    expect(choiceProblems(c)).toEqual([
      `${NEW} · a: verdict item "Lidl" is not the name of any choice`,
      `${NEW} · a: verdict criterion "easiest" is not in criteria`,
      `${NEW} · a: has verdicts but no asOf date`,
    ])
  })
  it('accepts correct verdicts', () => {
    const c = set({
      tasks: at(NEW, task({
        choices: {
          title: { en: 'c' }, items: [item], asOf: '2026-12-01', criteria: [{ id: 'cheapest', label: { en: 'Cheapest' } }],
          verdicts: [{ criterion: 'cheapest', item: 'Lidl Connect', why: { en: 'w' } }],
        },
      })),
    })
    expect(choiceProblems(c)).toEqual([])
  })
})

describe('9. review dates', () => {
  it('needs reviewBy for high volatility, and valid dates', () => {
    const c = set({
      tasks: at(NEW,
        task({ id: 'high', volatility: 'high' }),
        task({ id: 'low', volatility: 'low' }),
        task({ id: 'bad', reviewBy: 'soon' }),
        task({ id: 'asof', choices: { title: { en: 'c' }, items: [], asOf: 'Dec 2026' } }),
      ),
    })
    expect(reviewProblems(c)).toEqual([
      `${NEW} · high: volatility is high but reviewBy is missing`,
      `${NEW} · bad: reviewBy is not YYYY-MM-DD ("soon")`,
      `${NEW} · asof: choices.asOf is not YYYY-MM-DD ("Dec 2026")`,
    ])
  })
  it('does not fail when reviewBy has passed (that is npm run content:stale)', () => {
    expect(reviewProblems(set({ tasks: at(NEW, task({ volatility: 'high', reviewBy: '2020-01-01' })) }))).toEqual([])
  })
})

describe('10. invisible cards', () => {
  it('finds a new card that no persona sees, but not an old one', () => {
    const c = set({
      tasks: [
        ...at(NEW, task({ id: 'nobody', appliesTo: { purposes: 'all', cities: ['hamburg'] } }), task({ id: 'everyone' })),
        ...at(OLD, task({ id: 'old-nobody', appliesTo: { purposes: 'all', cities: ['hamburg'] } })),
      ],
    })
    expect(invisibleCards(c, today)).toEqual([`${NEW} · nobody: no persona sees this card (check appliesTo)`])
  })
})

describe('11. block coverage', () => {
  it('finds personas that see nothing from a block, and skips blocks with no cards', () => {
    const c = set({ tasks: at(NEW, task({ id: 'eu-only', block: 'B02', appliesTo: { purposes: 'all', euCitizen: true } })) })
    const out = blockCoverage(c, today)
    expect(out).toHaveLength(4)
    expect(out.every((m) => m.startsWith(`${NEW} · block B02: P`))).toBe(true)
    expect(out.join('\n')).toContain('P1 non-EU student')
    expect(out.join('\n')).not.toContain('P2 EU student')
    expect(out.join('\n')).not.toContain('B01')
  })
})

describe('12. topics and kinds', () => {
  const benefit = (id: string): Entitlement =>
    ({ id, category: 'money', title: { en: id }, valueHint: { en: 'x' }, who: { en: 'x' }, conditions: [], howTo: { en: 'x' }, appliesTo: { purposes: 'all' }, links: [], lastVerified: '2026-12-01', status: 'verified' }) as Entitlement
  const c = set({ tasks: at(NEW, task({ id: 't1' }), task({ id: 't2' })), entitlements: at(OLD, benefit('b1')) })
  const good: Taxonomy = { tasks: { t1: { topic: 'a', kind: 'action' }, t2: { topic: 'a', kind: 'guide' } }, benefits: { b1: { topic: 'a' } } }

  it('passes when everything is tagged and a topic has enough items', () => {
    expect(taxonomyProblems(c, ['a'], good)).toEqual([])
  })
  it('finds a card and a benefit without an entry', () => {
    const out = taxonomyProblems(c, ['a'], { tasks: { t1: good.tasks.t1 }, benefits: {} })
    expect(out).toContain(`${NEW} · t2: no topic and kind in src/content/taxonomy.json (tasks)`)
    expect(out).toContain(`${OLD} · b1: no topic in src/content/taxonomy.json (benefits)`)
  })
  it('finds an unknown topic and a wrong kind', () => {
    const tax = { tasks: { t1: { topic: 'zzz', kind: 'action' }, t2: { topic: 'a', kind: 'maybe' } }, benefits: { b1: { topic: 'a' } } } as unknown as Taxonomy
    const out = taxonomyProblems(c, ['a'], tax)
    expect(out).toContain(`${NEW} · t1: topic "zzz" is not in topics.json`)
    expect(out).toContain(`${NEW} · t2: kind "maybe" is not action or guide`)
  })
  it('finds entries that point at ids that do not exist', () => {
    const out = taxonomyProblems(c, ['a'], { ...good, tasks: { ...good.tasks, ghost: { topic: 'a', kind: 'action' } }, benefits: { ...good.benefits, phantom: { topic: 'a' } } })
    expect(out).toContain('src/content/taxonomy.json · ghost: no card with this id')
    expect(out).toContain('src/content/taxonomy.json · phantom: no benefit with this id')
  })
  it('finds a topic with too few items and a duplicate topic id', () => {
    expect(taxonomyProblems(c, ['a', 'b'], good)).toContain('src/content/topics.json · b: only 0 cards and benefits (at least 3)')
    expect(taxonomyProblems(c, ['a', 'a'], good)).toContain('src/content/topics.json: duplicate topic id')
  })
})

describe('13. freshness', () => {
  const ent = (over: Partial<Entitlement> = {}): Entitlement => ({
    id: 'kg', category: 'money', title: { en: 'k' }, valueHint: { en: 'v' }, who: { en: 'w' }, conditions: [], howTo: { en: 'h' },
    appliesTo: { purposes: 'all' }, links: [], lastVerified: '2026-12-01', sources: ['https://example.org/k'], status: 'verified', ...over,
  })

  it('accepts a change that was checked the same day or later', () => {
    const c = set({ tasks: at(NEW, task({ updatedOn: '2026-12-01', changeNote: { en: 'New amount.' } })), entitlements: at(OLD, ent({ updatedOn: '2026-11-30' })) })
    expect(freshnessProblems(c, '2026-12-20')).toEqual([])
  })

  it('catches a bad date, a future date, an update after the check, and a note without a date', () => {
    const c = set({
      tasks: at(NEW, task({ id: 'bad', updatedOn: 'Dec 2026' }), task({ id: 'future', updatedOn: '2027-01-01', lastVerified: '2027-01-02' }), task({ id: 'late', updatedOn: '2026-12-10' }), task({ id: 'note', changeNote: { en: 'x' } }), task({ id: 'blank', updatedOn: '2026-12-01', changeNote: { en: ' ' } })),
    })
    expect(freshnessProblems(c, '2026-12-20')).toEqual([
      `${NEW} · bad: updatedOn is not YYYY-MM-DD ("Dec 2026")`,
      `${NEW} · future: updatedOn 2027-01-01 is in the future`,
      `${NEW} · late: updatedOn 2026-12-10 is after lastVerified 2026-12-01 (a change must be checked the same day)`,
      `${NEW} · note: changeNote without updatedOn`,
      `${NEW} · blank: changeNote is empty`,
    ])
  })

  it('checks terms, words and benefits too, including reviewBy', () => {
    const c = set({
      entitlements: at(OLD, ent({ updatedOn: '2026-12-09' }), ent({ id: 'hi', volatility: 'high' }), ent({ id: 'bad', reviewBy: 'soon' })),
      terms: at('g.json', term({ updatedOn: '2026-12-09' })),
      words: at('r.json', word({ changeNote: { en: 'x' } })),
    })
    expect(freshnessProblems(c, '2026-12-20')).toEqual([
      `${OLD} · kg: updatedOn 2026-12-09 is after lastVerified 2026-12-01 (a change must be checked the same day)`,
      `${OLD} · hi: volatility is high but reviewBy is missing`,
      `${OLD} · bad: reviewBy is not YYYY-MM-DD ("soon")`,
      `g.json · anmeldung: updatedOn 2026-12-09 is after lastVerified 2026-12-01 (a change must be checked the same day)`,
      `r.json · moin: changeNote without updatedOn`,
    ])
  })
})

describe('14. essential cards', () => {
  it('accepts a verified card whose rule has only legal facts', () => {
    const c = set({ tasks: at(NEW, task({ essential: true, appliesTo: { purposes: ['study'], euCitizen: false, anyOf: [{ purposes: 'all', statuses: ['national_visa'] }] } })) })
    expect(essentialProblems(c)).toEqual([])
  })

  it('catches a draft, an answer-based rule (also inside anyOf) and a card that is not marked at all', () => {
    const c = set({
      tasks: at(
        NEW,
        task({ id: 'draft', essential: true, status: 'draft' }),
        task({ id: 'match', essential: true, appliesTo: { purposes: 'all', match: { household: ['children'] } } }),
        task({ id: 'nested', essential: true, appliesTo: { purposes: 'all', anyOf: [{ purposes: 'all', match: { drives: ['yes'] } }] } }),
        task({ id: 'plain', appliesTo: { purposes: 'all', match: { household: ['children'] } } }),
        task({ id: 'off', essential: false, appliesTo: { purposes: 'all', match: { household: ['children'] } } }),
      ),
    })
    expect(essentialProblems(c)).toEqual([
      `${NEW} · draft: essential, but not verified (a draft is never a must-see)`,
      `${NEW} · match: essential, but appliesTo uses match: an answer about household, housing or driving could hide it`,
      `${NEW} · nested: essential, but appliesTo uses match: an answer about household, housing or driving could hide it`,
    ])
  })
})

describe('15. parkWhen', () => {
  it('accepts real answers on an ordinary card', () => {
    const c = set({ tasks: at(NEW, task({ parkWhen: { contract: ['looking'], degree: ['done', 'not_needed'] } })) })
    expect(parkProblems(c)).toEqual([])
  })

  it('catches an essential card, an unknown field, an unknown option and an empty list', () => {
    const c = set({
      tasks: at(
        NEW,
        task({ id: 'key', essential: true, parkWhen: { contract: ['looking'] } }),
        task({ id: 'field', parkWhen: { nationality: ['x'] } as never }),
        task({ id: 'option', parkWhen: { admission: ['maybe'] } }),
        task({ id: 'empty', parkWhen: { degree: [] } }),
        task({ id: 'unless', parkUnless: { childAges: ['teen'] } }),
      ),
    })
    expect(parkProblems(c)).toEqual([
      `${NEW} · key: parkWhen on an essential card (a key step is never parked)`,
      `${NEW} · field: parkWhen field "nationality" is not an answer we ask`,
      `${NEW} · option: parkWhen.admission has "maybe", which is not an option of admission`,
      `${NEW} · empty: parkWhen.degree needs at least one option`,
      `${NEW} · unless: parkUnless.childAges has "teen", which is not an option of children_ages`,
    ])
  })
})

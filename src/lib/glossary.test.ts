import { describe, expect, it } from 'vitest'
import { fixtureTerms } from './glossaryFixture'
import { fixtureTask } from './taskFixture'
import { groupByLetter, oldestChecked, searchTerms, termsFor, visibleTerms } from './glossary'

const ids = (xs: { id: string }[]) => xs.map((x) => x.id)

describe('glossary search', () => {
  it('ignores case', () => {
    expect(ids(searchTerms(fixtureTerms, 'anmeldung'))).toEqual(['anmeldung'])
    expect(ids(searchTerms(fixtureTerms, 'ANMELD'))).toEqual(['anmeldung'])
  })
  it('finds Kündigung by kundigung and kuendigung', () => {
    expect(ids(searchTerms(fixtureTerms, 'kundigung'))).toEqual(['kuendigung'])
    expect(ids(searchTerms(fixtureTerms, 'kuendigung'))).toEqual(['kuendigung'])
    expect(ids(searchTerms(fixtureTerms, 'Kündigung'))).toEqual(['kuendigung'])
  })
  it('finds ß by ss and ä by a', () => {
    expect(ids(searchTerms(fixtureTerms, 'strasse'))).toEqual(['uebergabe'])
    expect(ids(searchTerms(fixtureTerms, 'arztin'))).toEqual(['aerztin'])
  })
  it('searches short and explain too', () => {
    expect(ids(searchTerms(fixtureTerms, 'buergeramt'))).toEqual(['anmeldung'])
    expect(ids(searchTerms(fixtureTerms, 'flat'))).toEqual(['uebergabe'])
  })
  it('returns everything for an empty query', () => {
    expect(searchTerms(fixtureTerms, '')).toEqual(fixtureTerms)
    expect(searchTerms(fixtureTerms, '   ')).toEqual(fixtureTerms)
  })
})

describe('glossary list', () => {
  it('groups by first letter, umlauts with their base letter', () => {
    const groups = groupByLetter(visibleTerms(fixtureTerms, false))
    expect(groups.map((g) => [g.letter, ids(g.terms)])).toEqual([
      ['A', ['anmeldung', 'aerztin']],
      ['K', ['kuendigung']],
      ['S', ['sim-karte']],
      ['U', ['uebergabe']],
    ])
  })
  it('hides drafts unless drafts are shown', () => {
    expect(ids(visibleTerms(fixtureTerms, false))).not.toContain('draft-word')
    expect(ids(visibleTerms(fixtureTerms, true))).toContain('draft-word')
  })
  it('names the oldest check date', () => {
    expect(oldestChecked(fixtureTerms)).toBe('2026-11-15')
    expect(oldestChecked([])).toBeUndefined()
  })
})

describe('Words to know on a task card', () => {
  it('keeps the card order and skips ids not in the glossary', () => {
    expect(ids(termsFor({ ...fixtureTask, terms: ['sim-karte', 'missing', 'anmeldung', 'sim-karte'] }, fixtureTerms))).toEqual(['sim-karte', 'anmeldung'])
  })
  it('is empty without terms or without a glossary', () => {
    expect(termsFor({ ...fixtureTask, terms: undefined }, fixtureTerms)).toEqual([])
    expect(termsFor(fixtureTask, [])).toEqual([])
  })
})

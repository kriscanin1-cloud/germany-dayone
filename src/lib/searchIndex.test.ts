import { describe, expect, it } from 'vitest'
import { activities } from './activities'
import { scenario } from './content'
import { matchingIds } from './search'
import { appIndex, ideaIndex, searchApp, taskIndex } from './searchIndex'
import type { Profile } from './types'

const student: Profile = { purpose: 'study', eu: false, citizenship: 'other', status: 'national_visa', arrival: '2026-10-01', state: 'DE-BY', cityId: 'muenchen' }
const euWorker: Profile = { purpose: 'work', eu: true, citizenship: 'eu', arrival: '2026-10-01', state: 'DE-BE', cityId: 'berlin' }

describe('app search over the real content', () => {
  it('indexes steps, benefits and words', () => {
    const kinds = new Set(appIndex().map((x) => x.doc.kind))
    expect(kinds).toEqual(new Set(['task', 'benefit', 'word']))
    expect(taskIndex().every((x) => x.doc.kind === 'task')).toBe(true)
  })
  it('finds the card, the benefit and the word for a German term', () => {
    const hits = searchApp('anmeldung', student)
    expect(hits.some((h) => h.doc.kind === 'task' && h.doc.id === 'anmeldung')).toBe(true)
    expect(hits.some((h) => h.doc.kind === 'word' && h.doc.id === 'anmeldung')).toBe(true)
  })
  it('finds German words without umlauts', () => {
    expect(searchApp('kundigung', student).some((h) => h.doc.kind === 'word')).toBe(true)
    expect(searchApp('kuendigung', student).length).toBe(searchApp('kundigung', student).length)
  })
  it('finds a card by a word in its steps, not only its title', () => {
    const ids = matchingIds(taskIndex(), 'passport')
    expect(ids.size).toBeGreaterThan(3)
  })
  it('puts a title hit first', () => {
    expect(searchApp('health insurance', student)[0].doc.title.toLowerCase()).toContain('insurance')
  })
  it('marks what is not meant for the person', () => {
    const eu = searchApp('residence permit', euWorker).find((h) => h.doc.id === 'residence-permit')
    const nonEu = searchApp('residence permit', student).find((h) => h.doc.id === 'residence-permit')
    expect(nonEu?.mine).toBe(true)
    expect(eu?.mine).toBe(false)
  })
  it('words are always for the person', () => {
    expect(searchApp('anmeldung', euWorker).filter((h) => h.doc.kind === 'word').every((h) => h.mine)).toBe(true)
  })
  it('does not index ids or links', () => {
    expect(searchApp('https', student)).toEqual([])
    expect(searchApp('offsetDays', student)).toEqual([])
  })
  it('finds ideas for Discover', () => {
    const idx = ideaIndex(activities)
    const first = activities[0]
    expect(matchingIds(idx, first.title.en.split(' ')[0]).has(first.id)).toBe(true)
  })
  it('knows every task card it should', () => {
    const shown = scenario.tasks.length
    expect(taskIndex().length).toBeLessThanOrEqual(shown)
    expect(taskIndex().length).toBeGreaterThan(100)
  })
})

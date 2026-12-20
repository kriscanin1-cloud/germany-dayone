import { describe, expect, it } from 'vitest'
import { choiceAnchor, choiceRows, hasPartner, nextCards, stepExtras, verdictCards } from './taskView'
import { fixtureOthers, fixtureTask } from './taskFixture'
import type { Choices, Profile } from './types'

const nonEu: Profile = { purpose: 'study', eu: false, citizenship: 'other', status: 'national_visa', arrival: '2026-10-01', state: 'DE-BE', cityId: 'berlin' }
const all = [fixtureTask, ...fixtureOthers]
const choices = fixtureTask.choices as Choices

describe('step extras', () => {
  it('lists only the filled fields, in the order where, when, cost', () => {
    expect(stepExtras(fixtureTask.steps[0]).map((e) => e.kind)).toEqual(['where', 'when', 'cost'])
    expect(stepExtras(fixtureTask.steps[1])).toEqual([{ kind: 'when', text: 'Same evening' }])
  })
  it('gives nothing for a plain step, so old cards look the same', () => {
    expect(stepExtras(fixtureTask.steps[2])).toEqual([])
    expect(stepExtras({ en: 'old step' })).toEqual([])
  })
  it('ignores empty text', () => {
    expect(stepExtras({ en: 'x', where: { en: '  ' } })).toEqual([])
  })
})

describe('verdict cards', () => {
  it('follow the order of criteria, not of the verdicts', () => {
    const cards = verdictCards(choices)
    expect(cards.map((c) => c.criterion.id)).toEqual(['easiest', 'cheapest'])
    expect(cards.map((c) => c.verdict.item)).toEqual(['Phone shop (Partner)', 'Discounter SIM'])
  })
  it('point to the anchor of the item they name', () => {
    for (const c of verdictCards(choices)) expect(choiceRows(choices).map((r) => r.anchor)).toContain(c.anchor)
  })
  it('skip a verdict with an unknown criterion and show nothing without verdicts', () => {
    expect(verdictCards({ ...choices, criteria: [{ id: 'easiest', label: { en: 'Easiest' } }] })).toHaveLength(1)
    expect(verdictCards({ title: { en: 't' }, items: choices.items })).toEqual([])
  })
})

describe('choice rows', () => {
  it('keep the order of the file even when an item is sponsored', () => {
    const names = choices.items.map((i) => i.name)
    expect(choiceRows(choices).map((r) => r.item.name)).toEqual(names)
    // move the partner to the end and to the middle: the order still follows the file
    const last = { ...choices, items: [...choices.items.slice(1), choices.items[0]] }
    expect(choiceRows(last).map((r) => r.item.name)).toEqual(last.items.map((i) => i.name))
    expect(choiceRows(last).at(-1)!.partner).toBe(true)
    const none = { ...choices, items: choices.items.map((i) => ({ ...i, sponsored: false })) }
    expect(choiceRows(none).map((r) => r.item.name)).toEqual(names)
  })
  it('mark only items with sponsored: true as partners', () => {
    expect(choiceRows(choices).map((r) => r.partner)).toEqual([true, false, false])
    expect(hasPartner(choices)).toBe(true)
    expect(hasPartner({ ...choices, items: choices.items.slice(1) })).toBe(false)
  })
  it('give every item a distinct anchor', () => {
    const anchors = choiceRows(choices).map((r) => r.anchor)
    expect(new Set(anchors).size).toBe(anchors.length)
  })
})

describe('choice anchor', () => {
  it('makes a safe id from any name', () => {
    expect(choiceAnchor('Lidl Connect')).toBe('choice-lidl-connect')
    expect(choiceAnchor('Süd & Co. (Partner)')).toBe('choice-sud-co-partner')
    expect(choiceAnchor('"><script>')).toBe('choice-script')
    expect(choiceAnchor('***')).toBe('choice-item')
  })
})

describe('After this', () => {
  it('links existing cards that apply, once, in file order, never the card itself', () => {
    expect(nextCards(fixtureTask, all, nonEu, false).map((t) => t.id)).toEqual(['fixture-bank'])
  })
  it('skips cards that do not apply to the profile', () => {
    expect(nextCards(fixtureTask, all, nonEu, true).map((t) => t.id)).toEqual(['fixture-bank', 'fixture-draft'])
    const eu: Profile = { ...nonEu, eu: true, citizenship: 'eu', status: undefined }
    expect(nextCards(fixtureTask, all, eu, true).map((t) => t.id)).toEqual(['fixture-bank', 'fixture-draft', 'fixture-eu-only'])
  })
  it('gives an empty list when there is no next', () => {
    expect(nextCards({ ...fixtureTask, next: undefined }, all, nonEu, true)).toEqual([])
  })
})

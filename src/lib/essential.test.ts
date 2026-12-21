import { describe, expect, it } from 'vitest'
import { scenario } from './content'
import { applies, planTasks } from './engine'
import { hiddenByAnswers, legalOnly, profileGrid } from './essential'
import type { Task } from './types'

const card = (over: Partial<Task> = {}): Task => ({
  id: 'x', category: 'status', title: { en: 'X' }, summary: { en: 's' }, why: { en: 'w' }, steps: [{ en: 's' }],
  documents: [], deadline: { offsetDays: 1, hard: false }, dependsOn: [], appliesTo: { purposes: 'all' },
  links: [], lastVerified: '2026-12-01', sources: ['https://example.org'], status: 'verified', essential: true, ...over,
})

describe('the answer grid', () => {
  const grid = profileGrid()
  it('covers every purpose, citizenship group and status, and profiles with answers missing', () => {
    expect(new Set(grid.map((p) => p.purpose)).size).toBe(5)
    expect(new Set(grid.map((p) => p.citizenship))).toEqual(new Set(['eu', 'best_friend', 'other']))
    expect(new Set(grid.map((p) => p.status).filter(Boolean)).size).toBe(11)
    expect(grid.some((p) => p.household === undefined && p.housing === undefined && p.drives === undefined)).toBe(true)
    expect(grid.length).toBeGreaterThan(10_000)
  })
  it('EU citizens have no status and no driving answer, as in the questionnaire', () => {
    for (const p of grid.filter((x) => x.eu)) {
      expect(p.status).toBeUndefined()
      expect(p.drives).toBeUndefined()
    }
  })
})

describe('hiddenByAnswers', () => {
  it('finds a card that an answer hides', () => {
    const hidden = hiddenByAnswers(card({ appliesTo: { purposes: 'all', match: { household: ['children'] } } }))
    expect(hidden.length).toBeGreaterThan(0)
    expect(hidden.every((p) => p.household !== 'children')).toBe(true)
  })
  it('finds it when a missing answer hides the card', () => {
    const hidden = hiddenByAnswers(card({ appliesTo: { purposes: 'all', match: { drives: ['yes', 'maybe', 'no'] } } }))
    expect(hidden.some((p) => p.drives === undefined)).toBe(true)
  })
  it('a card that is in the plan for every legal profile passes the plan check too', () => {
    const task = card({ appliesTo: { purposes: ['study'], euCitizen: false } })
    const legal = legalOnly(task.appliesTo)
    for (const p of profileGrid()) if (applies(legal, p)) expect(planTasks([task], p, []).map((x) => x.task.id)).toEqual([task.id])
  })
  it('finds nothing for a card that only legal facts can hide', () => {
    expect(hiddenByAnswers(card({ appliesTo: { purposes: ['study'], euCitizen: false, statuses: ['national_visa'] } }))).toEqual([])
  })
  it('legalOnly removes match everywhere and keeps the rest', () => {
    expect(legalOnly({ purposes: ['work'], match: { drives: ['yes'] }, anyOf: [{ purposes: 'all', euCitizen: true, match: { housing: ['soon'] } }] })).toEqual({
      purposes: ['work'],
      anyOf: [{ purposes: 'all', euCitizen: true }],
    })
  })
})

describe('real essential cards', () => {
  // No essential card is marked until the owner approves the list; this then covers each one that is.
  it('are never hidden by an answer, and are in the plan whenever the law says they apply', () => {
    const grid = profileGrid()
    for (const task of scenario.tasks.filter((t) => t.essential)) {
      expect(hiddenByAnswers(task, grid), task.id).toEqual([])
      const legal = legalOnly(task.appliesTo)
      for (const p of grid) if (applies(legal, p)) expect(planTasks([task], p, []).map((x) => x.task.id), task.id).toEqual([task.id])
    }
  })
})

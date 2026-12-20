import { describe, expect, it } from 'vitest'
import { planEntitlements, planTasks } from './engine'
import { taxonomy, topics, type Taxonomy } from './taxonomy'
import { scenario } from './content'
import { splitByKind, topicContent, topicSummaries } from './topicView'
import type { PlannedTask } from './engine'
import type { Entitlement, Profile, Task } from './types'

const tax: Taxonomy = {
  tasks: { a: { topic: 'x', kind: 'action' }, g: { topic: 'x', kind: 'guide' }, b: { topic: 'y', kind: 'action' } },
  benefits: { e1: { topic: 'x' }, e2: { topic: 'y' } },
}
const planned = (id: string, done = false): PlannedTask => ({ task: { id } as Task, due: new Date(2026, 9, 1), day: 1, week: 1, bucket: 'thisWeek', done, blockedBy: [] })
const benefit = (id: string): Entitlement => ({ id } as Entitlement)
const topic = (id: string) => ({ id, title: { en: id }, intro: { en: id } })

describe('kinds', () => {
  it('splits a plan into actions and guides, keeping the order', () => {
    const { actions, guides } = splitByKind([planned('g'), planned('a'), planned('b'), planned('unknown')], tax)
    expect(actions.map((p) => p.task.id)).toEqual(['a', 'b', 'unknown'])
    expect(guides.map((p) => p.task.id)).toEqual(['g'])
  })
})

describe('topic content and summaries', () => {
  const plan = [planned('a', true), planned('g'), planned('b')]
  it('gathers the cards and benefits of one topic', () => {
    const c = topicContent('x', plan, [benefit('e1'), benefit('e2')], tax)
    expect(c.actions.map((p) => p.task.id)).toEqual(['a'])
    expect(c.guides.map((p) => p.task.id)).toEqual(['g'])
    expect(c.benefits.map((b) => b.id)).toEqual(['e1'])
  })
  it('counts open actions and leaves out empty topics', () => {
    const s = topicSummaries([topic('x'), topic('y'), topic('z')], plan, [benefit('e1')], tax)
    expect(s.map((x) => x.topic.id)).toEqual(['x', 'y'])
    expect(s[0]).toMatchObject({ open: 0, actions: 1, guides: 1, benefits: 1 })
    expect(s[1]).toMatchObject({ open: 1, actions: 1, guides: 0, benefits: 0 })
  })
})

describe('with the real content', () => {
  const profile: Profile = { purpose: 'study', eu: false, citizenship: 'other', status: 'national_visa', arrival: '2026-10-01', state: 'DE-BY', cityId: 'muenchen' }
  const plan = planTasks(scenario.tasks, profile, [], { today: new Date(2026, 9, 5), showDrafts: false })
  const benefits = planEntitlements(scenario.entitlements, profile)
  it('puts every card of the plan into exactly one topic', () => {
    const per = topics.map((t) => topicContent(t.id, plan, benefits, taxonomy))
    const ids = per.flatMap((c) => [...c.actions, ...c.guides].map((p) => p.task.id))
    expect(ids.length).toBe(plan.length)
    expect(new Set(ids).size).toBe(plan.length)
    expect(per.flatMap((c) => c.benefits).length).toBe(benefits.length)
  })
  it('keeps only actions on the plan by week: far fewer than all cards in week 1', () => {
    const { actions } = splitByKind(plan, taxonomy)
    const week1 = (list: PlannedTask[]) => list.filter((p) => p.week === 1).length
    expect(week1(actions)).toBeLessThan(week1(plan) / 2)
  })
})

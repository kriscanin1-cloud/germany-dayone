import { describe, expect, it } from 'vitest'
import scenario from '../content/first30days.de.json'
import { applies, bucketFor, dueDate, isParked, parseDate, planEntitlements, planMilestones, planTasks } from './engine'
import type { Profile, Scenario, Task } from './types'

const s = scenario as unknown as Scenario
const s_tasks = s.tasks
const today = parseDate('2026-10-05')

const student: Profile = { purpose: 'study', eu: false, arrival: '2026-10-01', state: 'DE-BE', cityId: 'berlin' }
const euWorker: Profile = { purpose: 'work', eu: true, arrival: '2026-10-01', state: 'DE-BY', cityId: 'muenchen' }

describe('applies', () => {
  it('hides permit tasks for EU citizens', () => {
    const permit = s.tasks.find((t) => t.id === 'residence-permit')!
    expect(applies(permit.appliesTo, student)).toBe(true)
    expect(applies(permit.appliesTo, euWorker)).toBe(false)
  })

  it('filters by purpose', () => {
    const enrol = s.tasks.find((t) => t.id === 'university-enrolment')!
    expect(applies(enrol.appliesTo, student)).toBe(true)
    expect(applies(enrol.appliesTo, euWorker)).toBe(false)
  })

  it('filters by state and city', () => {
    expect(applies({ purposes: 'all', states: ['DE-BE'] }, student)).toBe(true)
    expect(applies({ purposes: 'all', states: ['DE-BY'] }, student)).toBe(false)
    expect(applies({ purposes: 'all', cities: ['berlin'] }, student)).toBe(true)
    expect(applies({ purposes: 'all', cities: ['berlin'] }, { ...student, cityId: undefined })).toBe(false)
  })
})

describe('planTasks', () => {
  it('hides drafts unless asked', () => {
    // all content is verified now, so mark one task as draft for this test
    const tasks = s.tasks.map((x) => (x.id === 'sim-card' ? { ...x, status: 'draft' as const } : x))
    const published = planTasks(tasks, student, [], { today })
    expect(published.every((p) => p.task.status === 'verified')).toBe(true)
    expect(planTasks(tasks, student, [], { today, showDrafts: true }).length).toBeGreaterThan(published.length)
  })

  it('puts dependencies before dependants', () => {
    const plan = planTasks(s.tasks, student, [], { today, showDrafts: true }).map((p) => p.task.id)
    expect(plan.indexOf('anmeldung')).toBeLessThan(plan.indexOf('residence-permit'))
    expect(plan.indexOf('health-insurance')).toBeLessThan(plan.indexOf('university-enrolment'))
  })

  it('marks done and blocked tasks', () => {
    const plan = planTasks(s.tasks, student, ['health-insurance'], { today, showDrafts: true })
    const hi = plan.find((p) => p.task.id === 'health-insurance')!
    const rp = plan.find((p) => p.task.id === 'residence-permit')!
    expect(hi.bucket).toBe('done')
    expect(rp.blockedBy).toEqual(['anmeldung'])
  })

  it('gives students and EU workers different plans', () => {
    const a = planTasks(s.tasks, student, [], { today, showDrafts: true }).map((p) => p.task.id)
    const b = planTasks(s.tasks, euWorker, [], { today, showDrafts: true }).map((p) => p.task.id)
    expect(a).toContain('university-enrolment')
    expect(b).not.toContain('residence-permit')
    expect(b).toContain('employer-documents')
  })
})

describe('bucketFor', () => {
  it('sorts into overdue / this week / next / later', () => {
    expect(bucketFor(parseDate('2026-10-04'), today, false)).toBe('overdue')
    expect(bucketFor(parseDate('2026-10-12'), today, false)).toBe('thisWeek')
    expect(bucketFor(parseDate('2026-10-19'), today, false)).toBe('next')
    expect(bucketFor(parseDate('2026-10-20'), today, false)).toBe('later')
    expect(bucketFor(parseDate('2026-10-01'), today, true)).toBe('done')
  })
})

describe('planEntitlements', () => {
  it('filters by profile', () => {
    const ids = planEntitlements(s.entitlements, student, { showDrafts: true }).map((e) => e.id)
    expect(ids).toContain('scholarships')
    expect(ids).not.toContain('recognition-advice')
  })
})

describe('residence status', () => {
  const permit = s.tasks.find((t) => t.id === 'residence-permit')!
  it('shows the permit task to people who do not hold a permit yet', () => {
    expect(applies(permit.appliesTo, { ...student, status: 'national_visa' })).toBe(true)
    expect(applies(permit.appliesTo, { ...student, status: 'not_sure' })).toBe(true)
  })
  it('hides it from people who already have a permit or have applied', () => {
    expect(applies(permit.appliesTo, { ...student, status: 'blue_card' })).toBe(false)
    expect(applies(permit.appliesTo, { ...student, status: 'fiktion' })).toBe(false)
    expect(applies(permit.appliesTo, { ...student, status: 'permanent' })).toBe(false)
  })
  it('status rules do not hide anything when no status is given', () => {
    expect(applies(permit.appliesTo, student)).toBe(true)
  })
})

describe('v3: citizenship, dates and answers', () => {
  const byId = new Map(s.tasks.map((t) => [t.id, t]))
  const israeli: Profile = { ...student, citizenship: 'best_friend', status: 'visa_free' }

  it('counts Anmeldung from the move-in date when known', () => {
    const t = byId.get('anmeldung')!
    expect(dueDate(t, student)).toEqual(parseDate('2026-10-14'))
    expect(dueDate(t, { ...student, moveIn: '2026-10-10' })).toEqual(parseDate('2026-10-23'))
  })

  it('counts the permit deadline from the visa end date when known', () => {
    const t = byId.get('residence-permit')!
    expect(dueDate(t, { ...student, visaEnd: '2026-12-31' })).toEqual(parseDate('2026-11-19'))
    expect(dueDate(t, student)).toEqual(parseDate('2026-10-15'))
  })

  it('gives § 41 nationals the 90-day permit task, not the visa one', () => {
    const ids = planTasks(s.tasks, israeli, [], { today, showDrafts: true }).map((p) => p.task.id)
    expect(ids).toContain('residence-permit-visa-free')
    expect(ids).not.toContain('residence-permit')
    expect(ids).not.toContain('tourist-visa-advice')
  })

  it('warns other tourists instead', () => {
    const ids = planTasks(s.tasks, { ...israeli, citizenship: 'other' }, [], { today, showDrafts: true }).map((p) => p.task.id)
    expect(ids).toContain('tourist-visa-advice')
    expect(ids).not.toContain('residence-permit-visa-free')
  })

  it('shows the licence swap only to non-EU drivers', () => {
    const t = byId.get('driving-licence')!
    expect(applies(t.appliesTo, { ...student, drives: 'yes' })).toBe(true)
    expect(applies(t.appliesTo, { ...student, drives: 'no' })).toBe(false)
    expect(applies(t.appliesTo, student)).toBe(false)
    expect(applies(t.appliesTo, { ...euWorker, drives: 'yes' })).toBe(false)
  })

  it('adds a housing task only while searching', () => {
    const t = byId.get('find-housing')!
    expect(applies(t.appliesTo, { ...student, housing: 'searching' })).toBe(true)
    expect(applies(t.appliesTo, { ...student, housing: 'moved_in' })).toBe(false)
  })

  it('Kindergeld appears for families with children', () => {
    const ids = (p: Profile) => planEntitlements(s.entitlements, p, { showDrafts: true }).map((e) => e.id)
    expect(ids({ ...student, household: 'children' })).toContain('kindergeld')
    expect(ids(student)).not.toContain('kindergeld')
  })

  it('milestones follow the profile', () => {
    const ids = (p: Profile) => planMilestones(s.milestones, p, { showDrafts: true }).map((m) => m.id)
    expect(ids({ ...student, status: 'blue_card' })).toContain('settlement-blue-card')
    expect(ids(euWorker)).toContain('eu-permanent-right')
    expect(ids(euWorker)).not.toContain('settlement-general')
    expect(ids(student)).toContain('naturalisation')
  })

  it('reports the day number from arrival', () => {
    const plan = planTasks(s.tasks, student, [], { today, showDrafts: true })
    expect(plan.find((p) => p.task.id === 'health-insurance')!.day).toBe(1)
  })
})

describe('specific cards', () => {
  it('people with protection status are pointed to counselling, not to study/work permit tasks', () => {
    const p: Profile = { ...student, citizenship: 'other', status: 'protection' }
    const ids = planTasks(s.tasks, p, [], { today, showDrafts: true }).map((x) => x.task.id)
    expect(ids).toContain('protection-counselling')
    expect(ids).not.toContain('residence-permit')
  })
  it('the phone task compares three ways to start', () => {
    expect(s.tasks.find((t) => t.id === 'sim-card')!.choices!.items).toHaveLength(3)
  })
})

describe('entitlements by status', () => {
  const ids = (p: Profile) => planEntitlements(s.entitlements, p, { showDrafts: true }).map((e) => e.id)
  it('every entitlement has a category and a "who" line', () => {
    for (const e of s.entitlements) {
      expect(['money', 'discount', 'learning', 'help'], e.id).toContain(e.category)
      expect(e.who.en.length, e.id).toBeGreaterThan(10)
    }
  })
  it('non-EU workers get Faire Integration, EU workers get Faire Mobilität', () => {
    const blueCard: Profile = { ...euWorker, eu: false, citizenship: 'other', status: 'blue_card' }
    expect(ids(blueCard)).toContain('faire-integration')
    expect(ids(blueCard)).not.toContain('faire-mobilitaet')
    expect(ids(euWorker)).toContain('faire-mobilitaet')
    expect(ids(euWorker)).not.toContain('faire-integration')
  })
  it('BAföG is not offered on a study visa, but is to EU students', () => {
    expect(ids({ ...student, status: 'national_visa' })).not.toContain('bafoeg')
    expect(ids({ ...student, eu: true, citizenship: 'eu' })).toContain('bafoeg')
  })
  it('Elterngeld is not offered to students on a study permit', () => {
    expect(ids({ ...student, household: 'children', status: 'temporary' })).not.toContain('elterngeld')
    expect(ids({ ...euWorker, household: 'children' })).toContain('elterngeld')
  })
  it('everyone sees the crisis line and the Deutschlandticket', () => {
    for (const p of [student, euWorker]) {
      expect(ids(p)).toContain('crisis-line')
      expect(ids(p)).toContain('deutschlandticket')
    }
  })
})

describe('parked cards (parkWhen)', () => {
  const card = (id: string, over: Partial<Task> = {}): Task =>
    ({ ...s.tasks.find((x) => x.id === 'sim-card')!, id, dependsOn: [], ...over }) as Task
  const tasks = [
    card('a', { parkWhen: { contract: ['looking'] } }),
    card('b'),
    card('c', { parkWhen: { contract: ['looking'] }, essential: true }),
    card('d', { dependsOn: ['a'] }),
  ]
  const looking: Profile = { ...euWorker, contract: 'looking' }
  const signed: Profile = { ...euWorker, contract: 'signed' }

  it('parks a card when any listed answer matches, never an essential card', () => {
    expect(isParked(tasks[0], looking)).toBe(true)
    expect(isParked(tasks[0], signed)).toBe(false)
    expect(isParked(tasks[0], euWorker)).toBe(false) // no answer: nothing is parked
    expect(isParked(tasks[2], looking)).toBe(false)
  })

  it('the plan leaves parked cards out, the parked list holds exactly those, and a parked card blocks nothing', () => {
    const ids = (parked: boolean, p: Profile) => planTasks(tasks, p, [], { today, parked }).map((x) => x.task.id)
    expect(ids(false, looking)).toEqual(expect.arrayContaining(['b', 'c', 'd']))
    expect(ids(false, looking)).not.toContain('a')
    expect(ids(true, looking)).toEqual(['a'])
    expect(planTasks(tasks, looking, [], { today }).find((x) => x.task.id === 'd')!.blockedBy).toEqual([])
    expect(ids(true, signed)).toEqual([])
    expect(ids(false, signed)).toContain('a')
  })
})

describe('parkUnless and list answers', () => {
  const card = (id: string, over: Partial<Task> = {}): Task =>
    ({ ...s_tasks.find((x) => x.id === 'sim-card')!, id, dependsOn: [], ...over }) as Task
  const kita = card('kita', { parkUnless: { childAges: ['baby', 'kita'] } })
  const school = card('school', { parkUnless: { childAges: ['kita', 'school'] } })
  const family: Profile = { ...euWorker, household: 'children' }

  it('shows a card to the people it is for and parks it for the others', () => {
    expect(isParked(kita, { ...family, childAges: ['baby'] })).toBe(false)
    expect(isParked(kita, { ...family, childAges: ['baby', 'school'] })).toBe(false)
    expect(isParked(kita, { ...family, childAges: ['school'] })).toBe(true)
    expect(isParked(school, { ...family, childAges: ['baby'] })).toBe(true)
    expect(isParked(school, { ...family, childAges: ['kita'] })).toBe(false)
  })

  it('no answer, or an empty one, parks nothing', () => {
    expect(isParked(kita, family)).toBe(false)
    expect(isParked(kita, { ...family, childAges: [] })).toBe(false)
  })

  it('never parks an essential card', () => {
    expect(isParked({ ...kita, essential: true }, { ...family, childAges: ['school'] })).toBe(false)
  })

  it('parkWhen also reads a list answer', () => {
    const c = card('c', { parkWhen: { childAges: ['school'] } })
    expect(isParked(c, { ...family, childAges: ['baby', 'school'] })).toBe(true)
    expect(isParked(c, { ...family, childAges: ['baby'] })).toBe(false)
  })
})

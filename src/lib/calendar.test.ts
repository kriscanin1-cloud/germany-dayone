import { describe, expect, it } from 'vitest'
import { calendarEvents, taskEvent } from './calendar'
import { planTasks } from './engine'
import { scenario } from './content'
import { buildIcs } from './ics'
import { taxonomy } from './taxonomy'
import type { Profile, Task } from './types'

const profile: Profile = { purpose: 'study', eu: false, citizenship: 'other', status: 'national_visa', arrival: '2026-12-01', state: 'DE-BE', cityId: 'berlin' }
const today = new Date(2026, 11, 21)
const card = (over: Partial<Task>): Task => ({
  id: 'x', category: 'status', title: { en: 'X' }, summary: { en: 'Do x' }, why: { en: 'w' }, steps: [{ en: 's' }],
  documents: [], deadline: { offsetDays: 30, hard: false }, dependsOn: [], appliesTo: { purposes: 'all' },
  links: [], lastVerified: '2026-12-01', sources: ['https://example.org'], status: 'verified', ...over,
})
const plan = (tasks: Task[], done: string[] = []) => planTasks(tasks, profile, done, { today })
const tax = { ...taxonomy, tasks: { ...taxonomy.tasks, x: { topic: 'money', kind: 'action' as const }, y: { topic: 'money', kind: 'guide' as const } } }

describe('taskEvent', () => {
  it('a legal deadline is reminded a week and a day before, other cards a day before', () => {
    expect(taskEvent(plan([card({ deadline: { offsetDays: 30, hard: true, note: { en: 'Within a month.' } } })])[0], today).remindDays).toEqual([7, 1])
    expect(taskEvent(plan([card({})])[0], today).remindDays).toEqual([1])
  })
  it('puts the due date in the event; a late card goes on today with "Late:"', () => {
    expect(taskEvent(plan([card({})])[0], today).date).toBe('2026-12-31')
    const late = taskEvent(plan([card({ deadline: { offsetDays: 3, hard: false } })])[0], today)
    expect(late.date).toBe('2026-12-21')
    expect(late.summary).toBe('Late: X')
  })
  it('links back to the card, only over https', () => {
    expect(taskEvent(plan([card({})])[0], today, 'https://example.org/app/').url).toBe('https://example.org/app/#/task/x')
    expect(taskEvent(plan([card({})])[0], today, 'http://example.org/app/').url).toBeUndefined()
    expect(taskEvent(plan([card({})])[0], today).url).toBeUndefined()
  })
  it('says what it is and that it is not legal advice', () => {
    const e = taskEvent(plan([card({ deadline: { offsetDays: 30, hard: true, note: { en: 'Within a month.' } } })])[0], today)
    expect(e.description).toBe('Do x\nWithin a month.\nGuidance, not legal advice.')
  })
})

describe('calendarEvents', () => {
  const tasks = [card({ id: 'x' }), card({ id: 'y' }), card({ id: 'z', deadline: { offsetDays: 20, hard: true } })]

  it('has open actions only: no guides, no done cards', () => {
    const ids = calendarEvents({ plan: plan(tasks, ['z']), tax, today }).map((e) => e.uid)
    expect(ids).toEqual(['task-x@germany-dayone'])
  })
  it('only: "hard" keeps the legal deadlines and no personal dates', () => {
    const ev = calendarEvents({ plan: plan(tasks), tax, today, only: 'hard', visaEnd: '2027-03-01' })
    expect(ev.map((e) => e.uid)).toEqual(['task-z@germany-dayone'])
  })
  it('leaves out open actions due after the horizon, but keeps legal deadlines however far', () => {
    const far = [card({ id: 'x', deadline: { offsetDays: 120, hard: false } }), card({ id: 'z', deadline: { offsetDays: 120, hard: true } })]
    expect(calendarEvents({ plan: plan(far), tax, today }).map((e) => e.uid)).toEqual(['task-z@germany-dayone'])
    expect(calendarEvents({ plan: plan(far), tax, today, horizonDays: 200 })).toHaveLength(2)
  })
  it('adds the visa and the passport date, with reminders, unless the date has passed', () => {
    const ev = calendarEvents({ plan: [], tax, today, visaEnd: '2027-03-01', passportEnd: '2026-01-01' })
    expect(ev.map((e) => e.uid)).toEqual(['visa-end@germany-dayone'])
    expect(ev[0].remindDays).toEqual([90, 42, 14])
    expect(calendarEvents({ plan: [], tax, today, visaEnd: '2026-12-21' })).toHaveLength(1)
  })
  it('ignores a date that is not a date', () => {
    expect(calendarEvents({ plan: [], tax, today, visaEnd: 'soon', passportEnd: '' })).toEqual([])
  })
})

describe('the real plan', () => {
  it('turns into a calendar file without errors, with every event dated and unique', () => {
    const p = planTasks(scenario.tasks, profile, [], { today })
    const events = calendarEvents({ plan: p, tax: taxonomy, today, appUrl: 'https://example.org/germany-dayone/', visaEnd: '2027-06-01', passportEnd: '2028-01-01' })
    expect(events.length).toBeGreaterThan(5)
    expect(new Set(events.map((e) => e.uid)).size).toBe(events.length)
    const text = buildIcs(events, new Date())
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(events.length)
    for (const l of text.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
  })
})

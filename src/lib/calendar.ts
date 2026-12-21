// Which deadlines go into the calendar file, and with which reminders. Pure functions, unit-tested.
import { daysBetween, parseDate, type PlannedTask } from './engine'
import { fmtDateIso } from './dates'
import type { IcsEvent } from './ics'
import { kindOf, type Taxonomy } from './taxonomy'
import type { Task } from './types'

export interface CalendarInput {
  plan: PlannedTask[]
  tax: Taxonomy
  today: Date
  /** where the app lives, e.g. https://example.org/germany-dayone/ (with the trailing slash); empty = no links */
  appUrl?: string
  visaEnd?: string
  passportEnd?: string
  /** all open actions (default) or only the legal deadlines */
  only?: 'hard'
  /** open actions due later than this many days are left out, so the calendar is not flooded; legal deadlines always stay */
  horizonDays?: number
}

/** The plan shows eight weeks at a time; the calendar does the same. */
export const HORIZON_DAYS = 56

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const DISCLAIMER = 'Guidance, not legal advice.'

/** A card as one event: due date (today if it is already late), reminders a week and a day before a legal deadline, else a day before. */
export function taskEventAt(task: Task, due: Date, today: Date, appUrl?: string): IcsEvent {
  const late = daysBetween(today, due) < 0
  const lines = [task.summary.en, task.deadline.note?.en, DISCLAIMER].filter(Boolean)
  return {
    uid: `task-${task.id}@germany-dayone`,
    date: fmtDateIso(late ? today : due),
    summary: `${late ? 'Late: ' : ''}${task.title.en}`,
    description: lines.join('\n'),
    url: appUrl?.startsWith('https://') ? `${appUrl}#/task/${task.id}` : undefined,
    remindDays: task.deadline.hard ? [7, 1] : [1],
  }
}

export const taskEvent = (p: PlannedTask, today: Date, appUrl?: string): IcsEvent => taskEventAt(p.task, p.due, today, appUrl)

export function calendarEvents({ plan, tax, today, appUrl, visaEnd, passportEnd, only, horizonDays = HORIZON_DAYS }: CalendarInput): IcsEvent[] {
  const out: IcsEvent[] = []
  for (const p of plan) {
    if (p.done || kindOf(p.task.id, tax) === 'guide') continue
    if (only === 'hard' && !p.task.deadline.hard) continue
    if (!p.task.deadline.hard && daysBetween(today, p.due) > horizonDays) continue
    out.push(taskEvent(p, today, appUrl))
  }
  if (!only) {
    const own = (uid: string, iso: string | undefined, summary: string, description: string, remindDays: number[]) => {
      // a date already in the past has nothing left to remind
      if (iso && ISO_DATE.test(iso) && daysBetween(today, parseDate(iso)) >= 0) out.push({ uid, date: iso, summary, description, remindDays })
    }
    own('visa-end@germany-dayone', visaEnd, 'Visa or residence permit ends', `Apply for the next permit before this date. ${DISCLAIMER}`, [90, 42, 14])
    own('passport-end@germany-dayone', passportEnd, 'Passport expires', `Your permit is tied to a valid passport. ${DISCLAIMER}`, [90, 30])
  }
  return out
}

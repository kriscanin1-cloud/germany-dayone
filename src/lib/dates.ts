// Countdown to an important date, with a level that decides how loudly we warn.
import { daysBetween, parseDate } from './engine'

export type Urgency = 'expired' | 'urgent' | 'soon' | 'ok'

/** urgent: under 6 weeks (permit appointments take that long); soon: under 3 months */
export function countdown(iso: string, today: Date = new Date()): { days: number; urgency: Urgency } {
  const days = daysBetween(today, parseDate(iso))
  const urgency: Urgency = days < 0 ? 'expired' : days <= 42 ? 'urgent' : days <= 90 ? 'soon' : 'ok'
  return { days, urgency }
}

export function humanDays(days: number): string {
  const a = Math.abs(days)
  const unit = a >= 60 ? `${Math.round(a / 30)} months` : a >= 14 ? `${Math.round(a / 7)} weeks` : `${a} day${a === 1 ? '' : 's'}`
  return days < 0 ? `${unit} ago` : `in ${unit}`
}

/** '2026-12-10' → '10 Dec 2026' (for “checked on …” notes) */
export function fmtChecked(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return iso
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(+m[1], +m[2] - 1, +m[3]))
}

/** A local calendar day as YYYY-MM-DD (never UTC, so late evenings keep their day). */
export function fmtDateIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

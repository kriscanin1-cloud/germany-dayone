// A calendar file (iCalendar, RFC 5545) built on the device: all-day events, each with reminders.
// Pure functions, unit-tested. Nothing here reads the clock: the caller passes `now`.

export interface IcsEvent {
  /** stable, so importing the file again updates the event instead of adding a copy */
  uid: string
  /** ISO date YYYY-MM-DD (an all-day event) */
  date: string
  summary: string
  description?: string
  /** https link back to the card */
  url?: string
  /** reminders: whole days before the date, each at 09:00 */
  remindDays: number[]
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Drops control characters (below space, and DEL), keeping tab and line breaks when asked. */
function dropControls(s: string, keep: string = ''): string {
  let out = ''
  for (const ch of s) {
    const c = ch.codePointAt(0)!
    if ((c < 32 && !keep.includes(ch)) || c === 127) continue
    out += ch
  }
  return out
}

/** Text values: backslash, semicolon, comma and line breaks escaped; other control characters dropped. */
export function escapeText(s: string): string {
  return dropControls(s, '\t\r\n')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

/** Lines are at most 75 octets; longer ones continue on the next line after one space. Never splits a character. */
export function fold(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const parts: string[] = []
  let cur = ''
  let size = 0
  let limit = 75
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (size + n > limit) {
      parts.push(cur)
      cur = ''
      size = 0
      limit = 74 // the leading space counts
    }
    cur += ch
    size += n
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

const pad = (n: number) => String(n).padStart(2, '0')

/** ISO date plus days, as YYYYMMDD (UTC arithmetic, so no daylight-saving drift). */
function compact(iso: string, plusDays = 0): string {
  const m = ISO_DATE.exec(iso)
  if (!m) throw new Error(`not a date: ${iso}`)
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + plusDays))
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`
}

function stamp(now: Date): string {
  return `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
}

/** A reminder N whole days before an all-day event, at 09:00: the event starts at 00:00, so 09:00 is N-1 days and 15 hours earlier. */
export function trigger(daysBefore: number): string {
  if (!Number.isInteger(daysBefore) || daysBefore < 1) throw new Error(`reminder must be a whole number of days, at least 1: ${daysBefore}`)
  return daysBefore === 1 ? '-PT15H' : `-P${daysBefore - 1}DT15H`
}

const uidOf = (s: string) => s.replace(/[^A-Za-z0-9._@-]/g, '-')

export function buildIcs(events: IcsEvent[], now: Date): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Day One Germany//Deadlines//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${uidOf(e.uid)}`, `DTSTAMP:${stamp(now)}`)
    lines.push(`DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(e.date, 1)}`)
    lines.push(`SUMMARY:${escapeText(e.summary)}`)
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`)
    if (e.url?.startsWith('https://')) lines.push(`URL:${dropControls(e.url).replaceAll(' ', '')}`)
    lines.push('TRANSP:TRANSPARENT')
    for (const d of e.remindDays) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(e.summary)}`, `TRIGGER:${trigger(d)}`, 'END:VALARM')
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

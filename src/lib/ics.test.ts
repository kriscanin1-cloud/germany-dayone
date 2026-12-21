import { describe, expect, it } from 'vitest'
import { buildIcs, escapeText, fold, trigger, type IcsEvent } from './ics'

const now = new Date(Date.UTC(2026, 11, 21, 10, 30, 5))
const ev = (over: Partial<IcsEvent> = {}): IcsEvent => ({ uid: 'task-anmeldung@germany-dayone', date: '2027-01-14', summary: 'Register your address', remindDays: [7, 1], ...over })

describe('escapeText', () => {
  it('escapes backslash, semicolon, comma and line breaks', () => {
    expect(escapeText('a;b,c\\d\ne\r\nf')).toBe('a\\;b\\,c\\\\d\\ne\\nf')
  })
  it('drops control characters, so a text can never start a new property', () => {
    expect(escapeText('x\u0000y\u0007z\u001b')).toBe('xyz')
    expect(escapeText('evil\r\nEND:VEVENT\r\nBEGIN:VEVENT')).not.toContain('\n')
  })
})

describe('fold', () => {
  it('leaves short lines alone', () => expect(fold('SUMMARY:short')).toBe('SUMMARY:short'))
  it('breaks long lines at 75 octets with CRLF and a space', () => {
    const lines = fold('DESCRIPTION:' + 'x'.repeat(200)).split('\r\n')
    expect(lines.length).toBeGreaterThan(2)
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
    expect(lines.slice(1).every((l) => l.startsWith(' '))).toBe(true)
    expect(lines.map((l, i) => (i ? l.slice(1) : l)).join('')).toBe('DESCRIPTION:' + 'x'.repeat(200))
  })
  it('never splits a multi-byte character', () => {
    const text = 'SUMMARY:' + 'ä€'.repeat(60)
    const back = fold(text).split('\r\n').map((l, i) => (i ? l.slice(1) : l)).join('')
    expect(back).toBe(text)
  })
})

describe('trigger', () => {
  it('is 09:00 on the day before, and N days before', () => {
    expect(trigger(1)).toBe('-PT15H')
    expect(trigger(2)).toBe('-P1DT15H')
    expect(trigger(7)).toBe('-P6DT15H')
  })
  it('refuses nonsense', () => {
    expect(() => trigger(0)).toThrow()
    expect(() => trigger(1.5)).toThrow()
  })
})

describe('buildIcs', () => {
  const text = buildIcs([ev({ description: 'Line one\nLine two, with; punctuation', url: 'https://example.org/app/#/task/anmeldung' })], now)
  const lines = text.split('\r\n')

  it('is a calendar with CRLF line ends and a final line end', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR')
    expect(lines.at(-2)).toBe('END:VCALENDAR')
    expect(text.endsWith('\r\n')).toBe(true)
    expect(text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  })
  it('has an all-day event that ends the next day, and a stable UID', () => {
    expect(lines).toContain('UID:task-anmeldung@germany-dayone')
    expect(lines).toContain('DTSTART;VALUE=DATE:20270114')
    expect(lines).toContain('DTEND;VALUE=DATE:20270115')
    expect(lines).toContain('DTSTAMP:20261221T103005Z')
  })
  it('rolls the end date over a month and a year', () => {
    expect(buildIcs([ev({ date: '2026-12-31' })], now)).toContain('DTEND;VALUE=DATE:20270101')
    expect(buildIcs([ev({ date: '2028-02-28' })], now)).toContain('DTEND;VALUE=DATE:20280229')
  })
  it('escapes the description and keeps the link', () => {
    expect(lines).toContain('DESCRIPTION:Line one\\nLine two\\, with\\; punctuation')
    expect(lines).toContain('URL:https://example.org/app/#/task/anmeldung')
  })
  it('has one alarm per reminder', () => {
    expect(lines.filter((l) => l === 'BEGIN:VALARM')).toHaveLength(2)
    expect(lines).toContain('TRIGGER:-P6DT15H')
    expect(lines).toContain('TRIGGER:-PT15H')
  })
  it('drops a link that is not https', () => {
    expect(buildIcs([ev({ url: 'javascript:alert(1)' })], now)).not.toContain('URL:')
  })
  it('refuses a bad date', () => {
    expect(() => buildIcs([ev({ date: 'soon' })], now)).toThrow()
  })
  it('an empty list is still a valid calendar', () => {
    expect(buildIcs([], now)).toBe('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Day One Germany//Deadlines//EN\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\nEND:VCALENDAR\r\n')
  })
  it('a uid is cleaned to safe characters', () => {
    expect(buildIcs([ev({ uid: 'a b;c\r\nX:y' })], now)).toContain('UID:a-b-c--X-y')
  })
})

import type { Taste } from './personal'
// Everything the app remembers lives on the device under one key.
// Every access is wrapped: private mode or blocked storage must never break the app.
import type { Meetup, Rsvp } from './people'
import type { Answers } from './questionnaire'
import type { Profile } from './types'

const KEY = 'dayone.v1'

export interface Saved {
  anonId: string
  profile?: Profile
  /** raw questionnaire answers, incl. free text — device only */
  answers?: Answers
  /** consent id the person ticked, e.g. 'research_v1' */
  consent?: string
  done: string[]
  /** activity ids the person removed with × */
  removed?: string[]
  /** activity ids the person ticked as tried */
  tried?: string[]
  /** People tab (fake door): meetups you created, your RSVPs and the notify switch — device only */
  meetups?: Meetup[]
  rsvps?: Record<string, Rsvp>
  notifyMeetups?: boolean
  /** Me tab: what you choose to share at meetups, plus private dates — device only */
  me?: MeInfo
  /** Discover → Personalise. Diet/alcohol can reveal religion (GDPR Art. 9): device only, never sent */
  taste?: Taste
  /** install screen answer: installed, later (shows a small bar) or dismissed (bar closed) */
  install?: 'installed' | 'later' | 'dismissed'
  /** computer only: the “use it on your phone” bar was closed */
  phoneBarClosed?: boolean
  /** opted out of the anonymous situation statistics (default: included) */
  noStats?: boolean
  /** feedback card on Next steps: sent, or closed with “Not now” — it is not shown again */
  feedback?: 'sent' | 'dismissed'
  createdAt: string
}

export interface MeInfo {
  /** first name or nickname — no surname needed */
  name?: string
  languages?: string[]
  interests?: string[]
  /** one line about you, max 120 characters */
  about?: string
  /** ISO date, private — for a renewal reminder */
  passportEnd?: string
}

let memory: Saved | null = null

const oneOf = <V extends string>(v: unknown, allowed: readonly V[]): V | undefined =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as V) : undefined

export function newId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    // older browsers without randomUUID: still a cryptographically random v4 uuid
    const b = crypto.getRandomValues(new Uint8Array(16))
    b[6] = (b[6] & 0x0f) | 0x40
    b[8] = (b[8] & 0x3f) | 0x80
    const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const strings = (v: unknown, max = 500): string[] | undefined =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length <= 200).slice(0, max) : undefined

/**
 * localStorage is input like any other: it can be edited, corrupted or from an older version.
 * Keep only fields of the expected type, so a bad value can't crash a screen.
 */
/** Answers are option ids, dates, short free text, string lists or a place — anything else is dropped. */
function cleanAnswers(raw: Record<string, unknown>): Saved['answers'] {
  const out: NonNullable<Saved['answers']> = {}
  for (const [k, v] of Object.entries(raw).slice(0, 100)) {
    if (k.length > 64) continue
    if (typeof v === 'string') out[k] = v.slice(0, 500)
    else if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === 'string').slice(0, 30).map((x) => x.slice(0, 64))
    else if (isObj(v) && typeof v.state === 'string' && /^DE-[A-Z]{2}$/.test(v.state))
      out[k] = { state: v.state as never, ...(typeof v.cityId === 'string' ? { cityId: v.cityId.slice(0, 64) } : {}) }
  }
  return out
}

export function sanitize(raw: unknown): Saved | null {
  if (!isObj(raw) || typeof raw.anonId !== 'string' || !UUID.test(raw.anonId)) return null
  const out: Saved = {
    anonId: raw.anonId,
    done: strings(raw.done) ?? [],
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
  if (isObj(raw.profile) && typeof raw.profile.arrival === 'string' && typeof raw.profile.state === 'string' && typeof raw.profile.purpose === 'string')
    out.profile = raw.profile as unknown as Saved['profile']
  if (isObj(raw.answers)) out.answers = cleanAnswers(raw.answers)
  if (typeof raw.consent === 'string') out.consent = raw.consent
  out.removed = strings(raw.removed)
  out.tried = strings(raw.tried)
  if (Array.isArray(raw.meetups)) out.meetups = raw.meetups.filter(isObj).slice(0, 100) as unknown as Saved['meetups']
  if (isObj(raw.rsvps)) out.rsvps = Object.fromEntries(Object.entries(raw.rsvps).filter(([, v]) => v === 'interested' || v === 'going')) as Saved['rsvps']
  if (typeof raw.notifyMeetups === 'boolean') out.notifyMeetups = raw.notifyMeetups
  if (isObj(raw.me))
    out.me = {
      name: typeof raw.me.name === 'string' ? raw.me.name.slice(0, 30) : undefined,
      about: typeof raw.me.about === 'string' ? raw.me.about.slice(0, 120) : undefined,
      languages: strings(raw.me.languages, 20),
      interests: strings(raw.me.interests, 30),
      passportEnd: typeof raw.me.passportEnd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.me.passportEnd) ? raw.me.passportEnd : undefined,
    }
  if (raw.phoneBarClosed === true) out.phoneBarClosed = true
  if (raw.noStats === true) out.noStats = true
  out.install = oneOf(raw.install, ['installed', 'later', 'dismissed'] as const)
  out.feedback = oneOf(raw.feedback, ['sent', 'dismissed'] as const)
  if (isObj(raw.taste))
    out.taste = {
      diet: oneOf(raw.taste.diet, ['all', 'vegetarian', 'vegan', 'halal', 'no_pork'] as const),
      alcohol: oneOf(raw.taste.alcohol, ['yes', 'no'] as const),
      company: oneOf(raw.taste.company, ['alone', 'partner', 'kids'] as const),
      pace: oneOf(raw.taste.pace, ['calm', 'mixed', 'active'] as const),
      budget: oneOf(raw.taste.budget, ['free', 'low', 'any'] as const),
    }
  return out
}

export function load(): Saved {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = sanitize(JSON.parse(raw))
      if (parsed) {
        memory = parsed
        return parsed
      }
    }
  } catch {
    /* fall through to a fresh state */
  }
  memory = { anonId: newId(), done: [], createdAt: new Date().toISOString() }
  save(memory)
  return memory
}

export function save(next: Saved): void {
  memory = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* keep the in-memory copy only */
  }
}

export function update(change: (s: Saved) => Saved): Saved {
  const next = change(load())
  save(next)
  return next
}

/** "Delete my data": clears the device copy and starts over with a new anonymous id. */
export function wipe(): void {
  memory = null
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing to clear */
  }
}

// What a card says about its age: when it was last checked, when its text last changed and, for a while, what changed.
// Pure functions, unit-tested. `lastVerified` = sources opened and compared; `updatedOn` = the text changed.
import { daysBetween, parseDate } from './engine'
import type { ContentDates } from './types'

/** How long a one-line "what changed" note stays under a card after the change. */
export const NOTE_DAYS = 60

export interface Freshness {
  /** ISO date; absent when the text has not changed since it was first published */
  updated?: string
  /** shown only for NOTE_DAYS after `updated` */
  note?: string
}

export function freshness(item: ContentDates, today: Date): Freshness {
  const { updatedOn, changeNote } = item
  if (!updatedOn) return {}
  const age = daysBetween(parseDate(updatedOn), today)
  return { updated: updatedOn, note: changeNote?.en && age >= 0 && age <= NOTE_DAYS ? changeNote.en : undefined }
}

import { describe, expect, it } from 'vitest'
import { freshness, NOTE_DAYS } from './freshness'
import { addDays, parseDate } from './engine'

const today = parseDate('2027-01-20')

describe('freshness', () => {
  it('says nothing when the text never changed', () => {
    expect(freshness({}, today)).toEqual({})
    expect(freshness({ changeNote: { en: 'x' } }, today)).toEqual({})
  })

  it('gives the update date, and the note while it is recent', () => {
    const f = freshness({ updatedOn: '2027-01-04', changeNote: { en: 'Kindergeld is now €267.' } }, today)
    expect(f).toEqual({ updated: '2027-01-04', note: 'Kindergeld is now €267.' })
  })

  it('drops the note after NOTE_DAYS, keeps the date', () => {
    const updatedOn = '2026-12-01'
    const day = (n: number) => addDays(parseDate(updatedOn), n)
    expect(freshness({ updatedOn, changeNote: { en: 'n' } }, day(NOTE_DAYS)).note).toBe('n')
    expect(freshness({ updatedOn, changeNote: { en: 'n' } }, day(NOTE_DAYS + 1))).toEqual({ updated: updatedOn })
  })

  it('has no note without a changeNote', () => {
    expect(freshness({ updatedOn: '2027-01-04' }, today)).toEqual({ updated: '2027-01-04' })
  })

  it('hides a note whose date is in the future', () => {
    expect(freshness({ updatedOn: '2027-02-01', changeNote: { en: 'n' } }, today).note).toBeUndefined()
  })
})

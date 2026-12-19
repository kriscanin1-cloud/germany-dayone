import { describe, expect, it } from 'vitest'
import { FEEDBACK_MAX, feedbackRow, shouldAskFeedback } from './feedback'
import type { Profile } from './types'

const profile = { purpose: 'study', arrival: '2026-12-01', state: 'DE-SN' } as Profile
const day = 24 * 60 * 60 * 1000
const created = '2026-12-10T10:00:00.000Z'

describe('when to ask for feedback', () => {
  it('waits until a later day', () => {
    expect(shouldAskFeedback({ profile, createdAt: created }, new Date(Date.parse(created) + day / 2))).toBe(false)
    expect(shouldAskFeedback({ profile, createdAt: created }, new Date(Date.parse(created) + day))).toBe(true)
  })
  it('never asks in example mode, twice, or with a broken date', () => {
    const later = new Date(Date.parse(created) + 3 * day)
    expect(shouldAskFeedback({ createdAt: created }, later)).toBe(false)
    expect(shouldAskFeedback({ profile, createdAt: created, feedback: 'sent' }, later)).toBe(false)
    expect(shouldAskFeedback({ profile, createdAt: created, feedback: 'dismissed' }, later)).toBe(false)
    expect(shouldAskFeedback({ profile, createdAt: 'yesterday' }, later)).toBe(false)
  })
})

describe('feedback row', () => {
  it('keeps a valid rating and trimmed text', () => {
    expect(feedbackRow(4, '  helpful  ')).toEqual({ rating: 4, message: 'helpful' })
    expect(feedbackRow(null, 'only text')).toEqual({ rating: null, message: 'only text' })
    expect(feedbackRow(5, '   ')).toEqual({ rating: 5, message: null })
  })
  it('drops bad ratings, cuts long text and sends nothing when empty', () => {
    expect(feedbackRow(9, '')).toBeNull()
    expect(feedbackRow(null, '  ')).toBeNull()
    expect(feedbackRow(3, 'x'.repeat(2000))!.message!.length).toBe(FEEDBACK_MAX)
  })
})

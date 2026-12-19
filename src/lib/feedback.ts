// In-app feedback: a 1–5 rating and an optional line of text.
// Sent to the `feedback` table WITHOUT any ID and with the day only (migration 006),
// so a message can't be joined to usage events, situations or a phone.
import type { Saved } from './storage'

export const FEEDBACK_MAX = 500
export const RATINGS = [1, 2, 3, 4, 5] as const

/**
 * Ask on Next steps only when the person has their own plan, hasn't answered or closed the card,
 * and comes back on a later day — the first visit is for the plan, not for questions.
 */
export function shouldAskFeedback(s: Pick<Saved, 'profile' | 'feedback' | 'createdAt'>, today: Date): boolean {
  if (!s.profile || s.feedback) return false
  const first = Date.parse(s.createdAt)
  if (Number.isNaN(first)) return false
  return today.getTime() - first >= 24 * 60 * 60 * 1000
}

/** The row we send: a valid rating, trimmed text or null. Returns null if there is nothing to send. */
export function feedbackRow(rating: number | null, message: string): { rating: number | null; message: string | null } | null {
  const r = rating !== null && (RATINGS as readonly number[]).includes(rating) ? rating : null
  const m = message.trim().slice(0, FEEDBACK_MAX) || null
  return r === null && m === null ? null : { rating: r, message: m }
}

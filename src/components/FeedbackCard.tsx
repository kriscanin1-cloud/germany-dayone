import { useState } from 'react'
import { sendFeedback } from '../lib/analytics'
import { FEEDBACK_MAX, RATINGS, feedbackRow } from '../lib/feedback'
import { t } from '../lib/i18n'

/** Rating 1–5 plus an optional line of text. `onLater` adds a “Not now” button (Next steps only). */
export function FeedbackCard({ onSent, onLater }: { onSent?: () => void; onLater?: () => void }) {
  const [rating, setRating] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const row = feedbackRow(rating, message)

  if (state === 'sent') {
    return (
      <div className="rounded-md border-2 border-ink p-4" role="status">
        <p className="font-semibold">{t('feedback.thanks')}</p>
      </div>
    )
  }

  const submit = async () => {
    if (!row) return
    setState('sending')
    const ok = await sendFeedback(row)
    setState(ok ? 'sent' : 'failed')
    if (ok) onSent?.()
  }

  return (
    <form
      className="rounded-md border-2 border-ink p-4"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <fieldset>
        <legend className="font-semibold">{t('feedback.q')}</legend>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {RATINGS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={rating === n}
              onClick={() => setRating(rating === n ? null : n)}
              className={`rounded-md border-2 py-2 font-sign text-xl font-bold ${rating === n ? 'border-ink bg-ink text-paper' : 'border-ink/20'}`}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="mt-1 flex justify-between text-xs text-muted">
          <span>{t('feedback.low')}</span>
          <span>{t('feedback.high')}</span>
        </p>
      </fieldset>
      <label className="mt-4 block font-semibold">
        {t('feedback.text')}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, FEEDBACK_MAX))}
          rows={3}
          maxLength={FEEDBACK_MAX}
          placeholder={t('feedback.textPh')}
          className="mt-2 w-full rounded-md border-2 border-ink bg-paper px-4 py-3 text-[17px] font-normal"
        />
      </label>
      <p className="mt-1 text-sm text-muted">{t('feedback.note')}</p>
      {state === 'failed' && <p className="mt-2 text-sm font-semibold text-alert">{t('feedback.failed')}</p>}
      <div className="mt-4 flex gap-2">
        {onLater && (
          <button type="button" onClick={onLater} className="flex-1 rounded-md border-2 border-ink py-2.5 font-semibold">
            {t('feedback.later')}
          </button>
        )}
        <button
          type="submit"
          disabled={!row || state === 'sending'}
          className="flex-1 rounded-md bg-ink py-2.5 font-semibold text-paper disabled:opacity-40"
        >
          {t('feedback.send')}
        </button>
      </div>
    </form>
  )
}

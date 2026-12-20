import { useState } from 'react'
import { sendFeedback } from '../lib/analytics'
import { FEEDBACK_MAX, feedbackRow } from '../lib/feedback'
import { t } from '../lib/i18n'

/**
 * Shown when a search finds nothing. The person decides to tell us, sees the text and presses Send.
 * It goes through the feedback path: no ID, tagged "Search:" so it can be told from other feedback.
 */
export function SearchMissing({ query }: { query: string }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(query.trim())
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  if (state === 'sent') return <p role="status" className="mt-4 font-semibold">{t('search.missingThanks')}</p>
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-4 rounded-md border-2 border-ink px-4 py-2.5 font-semibold">
        {t('search.missing')}
      </button>
    )
  const row = text.trim() ? feedbackRow(null, `Search: ${text}`) : null
  return (
    <form
      className="mt-4 rounded-md border-2 border-ink p-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!row) return
        setState('sending')
        setState((await sendFeedback(row)) ? 'sent' : 'failed')
      }}
    >
      <label className="block font-semibold">
        {t('search.missing')}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, FEEDBACK_MAX - 8))}
          rows={2}
          placeholder={t('search.missingPh')}
          className="mt-2 w-full rounded-md border-2 border-ink bg-paper px-3 py-2 text-[17px] font-normal"
        />
      </label>
      <p className="mt-1 text-sm text-muted">{t('search.missingNote')}</p>
      {state === 'failed' && <p className="mt-2 text-sm font-semibold text-alert">{t('feedback.failed')}</p>}
      <button type="submit" disabled={!row || state === 'sending'} className="mt-3 rounded-md bg-ink px-4 py-2.5 font-semibold text-paper disabled:opacity-40">
        {t('search.missingSend')}
      </button>
    </form>
  )
}

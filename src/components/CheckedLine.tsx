import { useState } from 'react'
import { fmtChecked } from '../lib/dates'
import { freshness } from '../lib/freshness'
import { t } from '../lib/i18n'
import type { ContentDates } from '../lib/types'

/** "Checked … on <date>. Updated <date>. <what changed>" — the update date and note appear only when the text changed. */
export function CheckedLine({ item, lastVerified, verified }: { item: ContentDates; lastVerified: string; verified: boolean }) {
  // one “today” per visit
  const [today] = useState(() => new Date())
  if (!verified) return <>{t('task.draftNote')}</>
  const f = freshness(item, today)
  return (
    <>
      {t('task.checked', { date: fmtChecked(lastVerified) })}
      {f.updated && <> {t('task.updated', { date: fmtChecked(f.updated) })}</>}
      {f.note && <> {f.note}</>}
    </>
  )
}

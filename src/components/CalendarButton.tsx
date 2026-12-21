import { useState } from 'react'
import { isStandalone, track } from '../lib/analytics'
import { saveCalendarFile } from '../lib/download'
import { buildIcs, type IcsEvent } from '../lib/ics'
import { t } from '../lib/i18n'

/** Builds the calendar file from `events()` when tapped, on this device, and hands it over. */
export function CalendarButton({
  label,
  filename,
  scope,
  events,
  secondary,
}: {
  label: string
  filename: string
  /** for the usage event: one of a few fixed words, never ids or dates */
  scope: 'all' | 'legal' | 'task'
  events: () => IcsEvent[]
  secondary?: boolean
}) {
  const [note, setNote] = useState<'none' | 'empty' | 'sent'>('none')
  const click = async () => {
    const list = events()
    if (list.length === 0) return setNote('empty')
    track('calendar_export', { scope })
    await saveCalendarFile(filename, buildIcs(list, new Date()), isStandalone())
    setNote('sent')
  }
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={click}
        className={`w-full rounded-md py-3 font-semibold ${secondary ? 'border-2 border-ink' : 'bg-ink text-paper'}`}
      >
        {label}
      </button>
      {note === 'empty' && <p role="status" className="mt-2 text-sm text-muted">{t('calendar.empty')}</p>}
      {note === 'sent' && <p role="status" className="mt-2 text-sm text-muted">{t('calendar.sent')}</p>}
    </div>
  )
}

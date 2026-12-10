import { useState } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../lib/analytics'
import { t } from '../lib/i18n'
import { shouldOfferInstall } from '../lib/install'
import { load, update } from '../lib/storage'

/** After “Later” on the install screen: a slim bar in the page flow (never over content), closable. */
export function InstallBar() {
  const [show, setShow] = useState(() => load().install === 'later' && shouldOfferInstall())
  if (!show) return null
  return (
    <div className="flex items-center gap-2 border-b-2 border-ink bg-sign px-4 py-1.5 text-sm">
      <Link to="/install" className="min-w-0 flex-1 py-1 font-semibold underline">
        {t('installBar.text')}
      </Link>
      <button
        type="button"
        aria-label={t('installBar.close')}
        onClick={() => {
          update((s) => ({ ...s, install: 'dismissed' }))
          track('install_bar_closed', {})
          setShow(false)
        }}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-lg leading-none"
      >
        ×
      </button>
    </div>
  )
}

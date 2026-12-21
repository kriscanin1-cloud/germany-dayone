import { t } from '../lib/i18n'

/** The "!" before the title of a key step (`essential: true`). */
export function KeyMark() {
  return (
    <span role="img" aria-label={t('task.key')} title={t('task.key')} className="mr-1 font-bold text-alert no-underline">
      !
    </span>
  )
}

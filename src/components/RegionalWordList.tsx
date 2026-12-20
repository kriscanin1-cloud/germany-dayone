import { fmtChecked } from '../lib/dates'
import { t } from '../lib/i18n'
import type { RegionalWord } from '../lib/types'

/** Regional words as a list: word and how to say it, meaning, when to use it, what to avoid, an example. */
export function RegionalWordList({ words }: { words: RegionalWord[] }) {
  const checked = words.map((x) => x.lastVerified).sort()[0]
  return (
    <>
      <ul className="divide-y divide-ink/15">
        {words.map((x) => (
          <li key={x.id} className="py-3">
            <p className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 font-sign text-xl font-bold break-words">{x.word}</span>
              {x.say && <span className="shrink-0 text-sm text-muted">{x.say}</span>}
            </p>
            {x.region && <p className="text-sm text-muted">{x.region.en}</p>}
            <p className="text-[15px] font-semibold">{x.meaning.en}</p>
            <p className="mt-1 text-[15px]">{x.use.en}</p>
            {x.avoid && (
              <p className="mt-1 border-l-4 border-alert pl-3 text-[15px]">
                <span className="font-semibold">{t('regional.avoid')}</span> {x.avoid.en}
              </p>
            )}
            {x.example && <p className="mt-1 text-[15px] text-muted">{x.example.en}</p>}
          </li>
        ))}
      </ul>
      {checked && <p className="mt-3 text-sm text-muted">{t('regional.checked', { date: fmtChecked(checked) })}</p>}
    </>
  )
}

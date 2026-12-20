import { Link } from 'react-router-dom'
import { RegionalWordList } from '../components/RegionalWordList'
import { cityGuide } from '../lib/cities'
import { fmtChecked } from '../lib/dates'
import { t } from '../lib/i18n'
import { toProfile } from '../lib/questionnaire'
import { regionalWords, wordsFor } from '../lib/regional'
import { sampleProfile } from '../lib/sample'
import { load } from '../lib/storage'
import { safeUrl } from '../lib/url'

/** Discover → Learn about your city: short chapters you can open one by one. */
export function CityGuide() {
  const saved = load()
  const profile = saved.profile && !saved.profile.citizenship && saved.answers ? toProfile(saved.answers) : (saved.profile ?? sampleProfile())
  const guide = cityGuide(profile.cityId)
  const words = wordsFor(regionalWords, profile.cityId, profile.state)

  return (
    <section>
      <Link to="/timeline?view=discover" className="text-sm font-semibold underline">
        {t('taste.back')}
      </Link>
      {!guide ? (
        <p className="mt-6">{t('city.none')}</p>
      ) : (
        <>
          <p className="mt-3 text-sm font-semibold text-muted">{t('city.kicker')}</p>
          <h1 className="font-sign text-[34px] leading-none font-bold">{guide.name}</h1>
          <p className="mt-3 text-[17px]">{guide.tagline}</p>

          <ul className="mt-6 divide-y divide-ink/15 border-y-2 border-ink">
            {guide.sections.map((s, i) => (
              <li key={s.id}>
                <details open={i === 0} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-baseline justify-between gap-3 [&::-webkit-details-marker]:hidden">
                    <span className="font-sign text-xl font-bold">{s.title.en}</span>
                    <span aria-hidden className="text-muted transition-transform group-open:rotate-90">›</span>
                  </summary>
                  {s.facts && (
                    <dl className="mt-2 space-y-1.5">
                      {s.facts.map((f) => (
                        <div key={f.label.en} className="flex gap-3 text-[15px]">
                          <dt className="w-20 shrink-0 text-muted">{f.label.en}</dt>
                          <dd className="font-semibold">{f.value.en}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {s.body.en && <p className="mt-2 text-[16px] leading-relaxed">{s.body.en}</p>}
                </details>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-sm text-muted">
            {t('city.checked', { date: fmtChecked(guide.lastVerified) })}{' '}
            {guide.sources.flatMap((u, i) => {
              const href = safeUrl(u)
              if (!href) return []
              return [
                i > 0 ? ', ' : '',
                <a key={u} href={href} target="_blank" rel="noopener noreferrer" className="underline">
                  {i + 1}
                </a>,
              ]
            })}
          </p>

          {words.length > 0 && (
            <>
              <h2 className="mt-8 border-b-2 border-ink pb-1 font-sign text-xl font-bold">{t('city.words')}</h2>
              <RegionalWordList words={words} />
            </>
          )}
        </>
      )}
    </section>
  )
}

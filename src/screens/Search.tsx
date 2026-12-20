import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SearchField } from '../components/SearchField'
import { SearchMissing } from '../components/SearchMissing'
import { eligibleActivities } from '../lib/activities'
import { t } from '../lib/i18n'
import { toProfile } from '../lib/questionnaire'
import { sampleProfile } from '../lib/sample'
import { matchingIds } from '../lib/search'
import { ideaIndex, searchApp, type AppHit } from '../lib/searchIndex'
import { load } from '../lib/storage'
import { useSearchTrack } from '../lib/useSearchTrack'

/** App-wide search: steps, benefits, German words and a count of Discover ideas. The query lives in the address (?q=), on this device only. */
export function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [today] = useState(() => new Date())
  const [saved] = useState(() => load())
  const [profile] = useState(() =>
    saved.profile && !saved.profile.citizenship && saved.answers ? toProfile(saved.answers) : (saved.profile ?? sampleProfile()),
  )

  const setQ = (v: string) => setParams(v ? { q: v } : {}, { replace: true, preventScrollReset: true })
  const hits = useMemo(() => searchApp(q, profile), [q, profile])
  const ideas = useMemo(() => {
    if (!q.trim()) return 0
    const list = eligibleActivities(profile, saved.removed, today, saved.taste)
    return matchingIds(ideaIndex(list), q).size
  }, [q, profile, saved.removed, saved.taste, today])

  const mine = hits.filter((h) => h.mine)
  const other = hits.filter((h) => !h.mine)
  const of = (list: AppHit[], kind: AppHit['doc']['kind']) => list.filter((h) => h.doc.kind === kind)
  const total = hits.length + ideas
  useSearchTrack('app', q, total)

  return (
    <section>
      <h1 className="font-sign text-[32px] leading-none font-bold">{t('search.title')}</h1>
      <div className="mt-4">
        <SearchField value={q} onChange={setQ} label={t('search.label')} placeholder={t('search.ph')} autoFocus />
      </div>

      {!q.trim() ? (
        <p className="mt-4 text-muted">{t('search.hint')}</p>
      ) : (
        <>
          <p role="status" className="mt-4 text-sm text-muted">
            {total === 0 ? t('search.none', { q: q.trim() }) : t('search.count', { n: String(total) })}
          </p>
          {total === 0 && <SearchMissing key={q.trim()} query={q} />}
          <Group title={t('search.steps')} hits={of(mine, 'task')} />
          <Group title={t('search.benefits')} hits={of(mine, 'benefit')} />
          <Group title={t('search.words')} hits={of(mine, 'word')} />
          {ideas > 0 && (
            <Link
              to={`/timeline?view=discover&q=${encodeURIComponent(q.trim())}`}
              className="mt-6 flex items-center justify-between gap-3 rounded-md border-2 border-ink p-3 font-semibold"
            >
              {t('search.ideas', { n: String(ideas) })}
              <span aria-hidden className="text-xl">›</span>
            </Link>
          )}
          {other.length > 0 && (
            <details className="mt-8 border-t-2 border-ink pt-3">
              <summary className="cursor-pointer font-sign text-xl font-bold">{t('search.other', { n: String(other.length) })}</summary>
              <p className="mt-2 text-sm text-muted">{t('search.otherNote')}</p>
              <ul className="mt-2">
                {other.map((h) => (
                  <Row key={h.doc.kind + h.doc.id} hit={h} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  )
}

function Group({ title, hits }: { title: string; hits: AppHit[] }) {
  if (hits.length === 0) return null
  return (
    <div className="mt-6">
      <h2 className="border-b-2 border-ink pb-1.5 font-sign text-2xl font-bold">{title}</h2>
      <ul>
        {hits.map((h) => (
          <Row key={h.doc.kind + h.doc.id} hit={h} />
        ))}
      </ul>
    </div>
  )
}

/** Where a result opens. A benefit that is not for the person has no card to open, as in "What you can get". */
function linkFor({ doc, mine }: AppHit): string | null {
  if (doc.kind === 'task') return `/task/${doc.id}`
  if (doc.kind === 'word') return `/glossary#${doc.id}`
  return mine ? `/entitled?open=${doc.id}` : null
}

function Row({ hit }: { hit: AppHit }) {
  const { doc } = hit
  const to = linkFor(hit)
  const title = (
    <>
      <span className={`text-[17px] leading-snug font-semibold ${doc.kind === 'word' ? 'font-sign' : ''}`}>{doc.title}</span>
      {doc.hint && <span className="ml-2 bg-sign px-1.5 text-[15px] font-semibold">{doc.hint}</span>}
      {doc.snippet && <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{doc.snippet}</span>}
    </>
  )
  return (
    <li className="border-b border-ink/15 py-3">
      {to ? (
        <Link to={to} className="block">
          {title}
        </Link>
      ) : (
        <div>{title}</div>
      )}
    </li>
  )
}

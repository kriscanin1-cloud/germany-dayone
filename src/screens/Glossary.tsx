import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { scenario, SHOW_DRAFTS } from '../lib/content'
import { fmtChecked } from '../lib/dates'
import { glossary, groupByLetter, oldestChecked, searchTerms } from '../lib/glossary'
import { t } from '../lib/i18n'
import type { Term } from '../lib/types'

const termId = (id: string) => `term-${id}`
const scrollToTerm = (id: string) => document.getElementById(termId(id))?.scrollIntoView({ block: 'start' })
/** '#anmeldung' → 'anmeldung', if the glossary has that word */
const hashTerm = (hash: string) => {
  let id = hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {
    return undefined
  }
  return glossary.some((x) => x.id === id) ? id : undefined
}

/** Glossary: German words, searchable, A–Z. /glossary#anmeldung opens that word. */
export function Glossary() {
  const { hash, key } = useLocation()
  const navigate = useNavigate()
  const target = hashTerm(hash)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Set<string>>(() => new Set(target ? [target] : []))
  // a new #word in the address (a chip on a task card, or Back/Forward): open it, show the full list
  const [seenHash, setSeenHash] = useState(hash)
  if (hash !== seenHash) {
    setSeenHash(hash)
    if (target) {
      setQuery('')
      setOpen((o) => new Set(o).add(target))
    }
  }
  // after the layout's scroll-to-top has run
  useEffect(() => {
    if (target) setTimeout(() => scrollToTerm(target), 0)
  }, [target, hash])

  /** "See also": opens the word and scrolls to it. Not a #link: the hash belongs to the router. */
  const show = (id: string) => {
    setQuery('')
    setOpen((o) => new Set(o).add(id))
    setTimeout(() => scrollToTerm(id), 0)
  }

  const groups = groupByLetter(searchTerms(glossary, query))
  const checked = oldestChecked(glossary)

  return (
    <section>
      <button
        type="button"
        onClick={() => (key === 'default' ? navigate('/timeline?view=discover') : navigate(-1))}
        className="text-sm font-semibold underline"
      >
        {t('glossary.back')}
      </button>
      <h1 className="mt-3 font-sign text-[32px] leading-none font-bold">{t('glossary.title')}</h1>

      {glossary.length === 0 ? (
        <p className="mt-6">{t('glossary.none')}</p>
      ) : (
        <>
          <p className="mt-3 text-[17px]">{t('glossary.intro')}</p>
          <label className="mt-5 block">
            <span className="sr-only">{t('glossary.search')}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('glossary.searchPh')}
              className="w-full rounded-md border-2 border-ink bg-paper px-3 py-2.5 text-[17px]"
            />
          </label>

          {groups.length === 0 ? (
            <p className="mt-6 text-muted">{t('glossary.empty', { q: query.trim() })}</p>
          ) : (
            groups.map((g) => (
              <div key={g.letter} className="mt-6">
                <h2 className="border-b-2 border-ink pb-1 font-sign text-xl font-bold">{g.letter}</h2>
                <ul className="divide-y divide-ink/15">
                  {g.terms.map((x) => (
                    <TermRow
                      key={x.id}
                      term={x}
                      open={open.has(x.id)}
                      onToggle={(isOpen) =>
                        setOpen((o) => {
                          const n = new Set(o)
                          if (isOpen) n.add(x.id)
                          else n.delete(x.id)
                          return n
                        })
                      }
                      onSee={show}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}

          {checked && <p className="mt-6 text-sm text-muted">{t('glossary.checked', { date: fmtChecked(checked) })}</p>}
        </>
      )}
    </section>
  )
}

function TermRow({ term, open, onToggle, onSee }: { term: Term; open: boolean; onToggle: (open: boolean) => void; onSee: (id: string) => void }) {
  const byId = new Map(glossary.map((x) => [x.id, x]))
  const seeAlso = (term.seeAlso ?? []).flatMap((id) => byId.get(id) ?? [])
  const tasks = (term.tasks ?? []).flatMap((id) => scenario.tasks.find((x) => x.id === id && (SHOW_DRAFTS || x.status === 'verified')) ?? [])

  return (
    <li id={termId(term.id)} className="scroll-mt-4">
      <details open={open} onToggle={(e) => onToggle(e.currentTarget.open)} className="group py-3">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 font-sign text-xl font-bold break-words">{term.term}</span>
            {term.say && <span className="shrink-0 text-sm text-muted">{term.say}</span>}
          </span>
          <span className="block text-[15px]">{term.short.en}</span>
        </summary>
        <p className="mt-2 text-[16px] leading-relaxed">{term.explain.en}</p>
        {seeAlso.length > 0 && (
          <p className="mt-2 text-[15px]">
            <span className="text-muted">{t('glossary.seeAlso')}</span>{' '}
            {seeAlso.map((x, i) => (
              <span key={x.id}>
                {i > 0 && ', '}
                <button type="button" onClick={() => onSee(x.id)} className="font-semibold underline">
                  {x.term}
                </button>
              </span>
            ))}
          </p>
        )}
        {tasks.length > 0 && (
          <div className="mt-2 text-[15px]">
            <p className="text-muted">{t('glossary.tasks')}</p>
            <ul className="space-y-1">
              {tasks.map((x) => (
                <li key={x.id}>
                  <Link to={`/task/${x.id}`} className="font-semibold underline">
                    {x.title.en} ›
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </details>
    </li>
  )
}

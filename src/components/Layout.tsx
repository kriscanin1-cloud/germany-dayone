import { Suspense, useEffect, useRef } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { HAS_DRAFTS, SHOW_DRAFTS } from '../lib/content'
import { glossary } from '../lib/glossary'
import { t } from '../lib/i18n'
import { PhoneBar } from './PhoneBar'
import { InstallBar } from './InstallBar'
import { load } from '../lib/storage'
import { track } from '../lib/analytics'
import { tabFor, type Tab } from '../lib/nav'
import { pageTitle } from '../lib/pageTitle'
import { screenOf } from '../lib/screen'

// Words has its own item once there are words to show
const tabs: { id: Tab; to: string; label: string; fromTab?: boolean }[] = [
  { id: 'plan', to: '/plan', label: t('nav.timeline') },
  { id: 'topics', to: '/topics', label: t('nav.topics') },
  { id: 'discover', to: '/discover', label: t('nav.discover') },
  ...(glossary.length > 0 ? [{ id: 'glossary' as const, to: '/glossary', label: t('nav.words'), fromTab: true }] : []),
  { id: 'me', to: '/me', label: t('nav.me') },
]

export function Layout() {
  const { pathname, state } = useLocation()
  // the browser tab / history says where the person is
  useEffect(() => {
    const title = pageTitle(pathname)
    if (title) document.title = title
  }, [pathname])
  // after a screen change, move focus to its heading so a screen reader announces the new page.
  // Screens load on demand, so wait (briefly) for the heading to exist. Not on the first load.
  const first = useRef(true)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    // the search box takes focus by itself
    if (pathname === '/search') return
    const root = main.current
    if (!root) return
    const focusHeading = () => {
      const h = root.querySelector('h1')
      if (!h) return false
      h.setAttribute('tabindex', '-1')
      h.focus({ preventScroll: true })
      return true
    }
    if (focusHeading()) return
    const watch = new MutationObserver(() => focusHeading() && watch.disconnect())
    watch.observe(root, { childList: true, subtree: true })
    const stop = setTimeout(() => watch.disconnect(), 3000)
    return () => {
      watch.disconnect()
      clearTimeout(stop)
    }
  }, [pathname])
  // which parts people open: one event per screen change, route name only (no ids), example mode flagged
  useEffect(() => {
    const screen = screenOf(pathname)
    if (screen) void track('screen_viewed', { screen, example: !load().profile })
  }, [pathname])
  // task pages belong to the Timeline tab
  const current = tabFor(pathname, (state as { from?: string } | null)?.from)
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-paper">
      {/* new screens start at the top; Back returns to where the person was in the list */}
      <ScrollRestoration />
      <button
        type="button"
        onClick={() => main.current?.focus({ preventScroll: false })}
        className="sr-only focus:not-sr-only focus:m-2 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:font-semibold focus:text-paper"
      >
        {t('nav.skip')}
      </button>
      {SHOW_DRAFTS && HAS_DRAFTS && (
        <p className="border-b border-ink/15 bg-sign-soft px-4 py-1.5 text-center text-sm">{t('draft.banner')}</p>
      )}
      <PhoneBar />
      <InstallBar />
      {!load().profile && pathname !== '/about' && (
        <div className="flex items-center justify-between gap-3 bg-ink px-4 py-2.5 text-paper">
          <p className="text-sm leading-snug">{t('sample.banner')}</p>
          <Link to="/" className="shrink-0 rounded-md bg-sign px-3 py-1.5 text-sm font-semibold text-ink">
            {t('sample.cta')}
          </Link>
        </div>
      )}
      {pathname !== '/search' && (
        <div className="flex items-center justify-between px-5 pt-2">
          <span className="font-sign text-lg font-bold">Day One</span>
          <Link to="/search" aria-label={t('search.open')} className="-mr-2 grid h-11 w-11 place-items-center rounded-md">
            <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5 21 21" />
            </svg>
          </Link>
        </div>
      )}
      <main ref={main} tabIndex={-1} className="flex-1 px-5 pt-3 pb-28 outline-none">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      <nav aria-label={t('nav.label')} className="safe-bottom fixed inset-x-0 bottom-0 mx-auto max-w-md border-t-2 border-ink bg-paper">
        <ul className={`grid gap-1 p-1.5 ${tabs.length > 4 ? 'grid-cols-5' : 'grid-cols-4'}`}>
          {tabs.map((tab) => (
            <li key={tab.id}>
              <Link
                to={tab.to}
                aria-current={tab.id === current ? 'page' : undefined}
                state={tab.fromTab ? { tab: true } : undefined}
                className={`block rounded-md py-3 text-center text-[15px] font-semibold ${
                  tab.id === current ? 'bg-sign text-ink' : 'text-muted'
                }`}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

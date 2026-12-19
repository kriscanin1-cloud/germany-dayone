import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { t } from '../lib/i18n'

const FEEDBACK = 'https://github.com/kriscanin1-cloud/germany-dayone/issues'

/** About, how we check information, and privacy — one page with three anchors (#about, #checking, #privacy). */
export function About() {
  const { hash, key } = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    // after the layout's scroll-to-top has run
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 0)
  }, [hash])

  return (
    <section>
      <button type="button" onClick={() => (key === 'default' ? navigate('/') : navigate(-1))} className="text-sm font-semibold underline">
        {t('about.back')}
      </button>
      <h1 className="mt-3 font-sign text-[32px] leading-none font-bold">{t('about.title')}</h1>

      <nav aria-label={t('about.title')} className="mt-5 flex flex-wrap gap-2">
        {(['about', 'checking', 'privacy'] as const).map((id) => (
          <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }} className="rounded-md border-2 border-ink/20 px-3 py-1.5 text-[15px] font-semibold">
            {t(`about.nav.${id}`)}
          </a>
        ))}
      </nav>

      <Part id="about" title={t('about.h')}>
        <p>{t('about.p1')}</p>
        <p>{t('about.p2')}</p>
        <p>{t('about.p3')}</p>
      </Part>

      <Part id="checking" title={t('check.h')}>
        <p>{t('check.p1')}</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>{t('check.l1')}</li>
          <li>{t('check.l2')}</li>
          <li>{t('check.l3')}</li>
        </ul>
        <p>{t('check.p2')}</p>
        <p>{t('check.p3')}</p>
        <p className="border-l-4 border-sign pl-3">{t('check.legal')}</p>
      </Part>

      <Part id="privacy" title={t('privacy.h')}>
        <p className="font-semibold">{t('privacy.device.h')}</p>
        <p>{t('privacy.device')}</p>
        <p className="font-semibold">{t('privacy.events.h')}</p>
        <p>{t('privacy.events')}</p>
        <p className="font-semibold">{t('privacy.research.h')}</p>
        <p>{t('privacy.research')}</p>
        <p className="font-semibold">{t('privacy.feedback.h')}</p>
        <p>{t('privacy.feedback')}</p>
        <p className="font-semibold">{t('privacy.never.h')}</p>
        <p>{t('privacy.never')}</p>
        <p className="font-semibold">{t('privacy.rights.h')}</p>
        <p>
          {t('privacy.rights')}{' '}
          <Link to="/me" className="font-semibold underline">
            {t('privacy.rights.link')}
          </Link>
        </p>
        <p className="text-sm text-muted">{t('privacy.pilot')}</p>
      </Part>

      <p className="mt-10">
        <a href={FEEDBACK} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
          {t('about.feedback')}
        </a>
      </p>
    </section>
  )
}

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div id={id} className="mt-9 scroll-mt-6">
      <h2 className="border-b-2 border-ink pb-1.5 font-sign text-2xl font-bold">{title}</h2>
      <div className="mt-3 space-y-3 text-[17px] leading-relaxed">{children}</div>
    </div>
  )
}

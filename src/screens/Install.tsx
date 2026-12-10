import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { track } from '../lib/analytics'
import { t } from '../lib/i18n'
import { canPrompt, onInstallChange, platform, promptInstall } from '../lib/install'
import { update } from '../lib/storage'

/** Between Welcome and the questionnaire: put Day One on the home screen first. */
export function Install({ onDone }: { onDone?: () => void } = {}) {
  const navigate = useNavigate()
  const os = platform()
  const [nativeReady, setNativeReady] = useState(canPrompt())
  const [installed, setInstalled] = useState(false)
  useEffect(() => onInstallChange(() => setNativeReady(canPrompt())), [])
  useEffect(() => {
    track('install_screen_shown', { platform: os })
  }, [os])

  const install = async () => {
    const outcome = await promptInstall()
    track('install_prompt', { outcome })
    if (outcome === 'accepted') markInstalled()
  }
  const markInstalled = () => {
    update((s) => ({ ...s, install: 'installed' }))
    track('install_confirmed', { platform: os })
    setInstalled(true)
  }
  const later = () => {
    update((s) => ({ ...s, install: s.install === 'dismissed' ? 'dismissed' : 'later' }))
    track('install_later', { platform: os })
    if (onDone) onDone()
    else navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-paper px-6 pt-10 pb-8">
      <p className="font-sign text-lg font-semibold text-muted">{t('install.step')}</p>
      <h1 className="mt-2 font-sign text-[32px] leading-[1.1] font-bold">{t('install.title')}</h1>
      <p className="mt-3 text-lg">{t('install.why')}</p>

      {installed ? (
        <p className="mt-8 rounded-md border-2 border-ink bg-sign p-4 font-semibold">{t('install.done')}</p>
      ) : os === 'ios' ? (
        <ol className="mt-8 space-y-5">
          <Step n={1}>
            {t('install.ios.1')} <ShareIcon />
          </Step>
          <Step n={2}>{t('install.ios.2')}</Step>
          <Step n={3}>{t('install.ios.3')}</Step>
        </ol>
      ) : nativeReady ? (
        <button type="button" onClick={install} className="mt-8 w-full rounded-md border-2 border-ink bg-sign py-4 text-lg font-semibold">
          {t('install.button')}
        </button>
      ) : (
        <ol className="mt-8 space-y-5">
          <Step n={1}>{t('install.android.1')}</Step>
          <Step n={2}>{t('install.android.2')}</Step>
          <Step n={3}>{t('install.android.3')}</Step>
        </ol>
      )}

      <p className="mt-8 border-l-4 border-sign pl-3 text-sm">{t('install.note')}</p>

      <div className="safe-bottom mt-auto space-y-3 pt-10">
        {installed ? (
          <button type="button" onClick={() => (onDone ? onDone() : navigate('/', { replace: true }))} className="block w-full rounded-md border-2 border-ink py-3.5 text-center font-semibold">
            {t('install.continueHere')}
          </button>
        ) : (
          <>
            <button type="button" onClick={markInstalled} className="block w-full rounded-md bg-ink py-4 text-center text-lg font-semibold text-paper">
              {t('install.installed')}
            </button>
            <button type="button" onClick={later} className="block w-full rounded-md border-2 border-ink py-3.5 text-center font-semibold">
              {t('install.later')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-semibold text-sign">{n}</span>
      <span className="pt-0.5 text-lg leading-snug">{children}</span>
    </li>
  )
}

function ShareIcon() {
  return (
    <svg aria-label={t('install.shareIcon')} role="img" viewBox="0 0 24 24" className="ml-1 inline h-6 w-6 align-[-4px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  )
}

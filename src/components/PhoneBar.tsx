import { useMemo, useState } from 'react'
import qrcode from 'qrcode-generator'
import { track } from '../lib/analytics'
import { t } from '../lib/i18n'
import { isStandalone } from '../lib/analytics'
import { platform } from '../lib/install'
import { load, update } from '../lib/storage'

/** The app's own address (no #/route), so the QR opens the start screen on the phone. */
function appUrl(): string {
  return window.location.origin + import.meta.env.BASE_URL
}

/** Drawn as SVG rects from the QR matrix — no images, no inline HTML. */
function Qr({ text, size = 112 }: { text: string; size?: number }) {
  const cells = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(text)
    q.make()
    const n = q.getModuleCount()
    const dark: [number, number][] = []
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) dark.push([c, r])
    return { n, dark }
  }, [text])
  const pad = 2
  const w = cells.n + pad * 2
  return (
    <svg role="img" aria-label={t('phoneBar.qr')} width={size} height={size} viewBox={`0 0 ${w} ${w}`} shapeRendering="crispEdges" className="shrink-0 bg-paper">
      <rect width={w} height={w} fill="#fff" />
      {cells.dark.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x + pad} y={y + pad} width="1" height="1" fill="#000" />
      ))}
    </svg>
  )
}

/** On a computer: first line says Day One is made for phones, with a QR code to the same address. */
export function PhoneBar() {
  const [show, setShow] = useState(() => platform() === 'desktop' && !isStandalone() && !load().phoneBarClosed)
  if (!show) return null
  const url = appUrl()
  return (
    <div className="flex items-center gap-4 border-b-2 border-ink bg-sign px-4 py-3">
      <Qr text={url} />
      <div className="min-w-0 flex-1">
        <p className="font-sign text-lg leading-tight font-bold">{t('phoneBar.title')}</p>
        <p className="mt-1 text-sm">{t('phoneBar.body')}</p>
        <p className="mt-1 text-xs break-all text-ink/70">{url.replace(/^https:\/\//, '')}</p>
        <button
          type="button"
          onClick={() => {
            update((s) => ({ ...s, phoneBarClosed: true }))
            track('phone_bar_closed', {})
            setShow(false)
          }}
          className="mt-2 rounded-md border-2 border-ink bg-paper px-3 py-1.5 text-sm font-semibold"
        >
          {t('phoneBar.continue')}
        </button>
      </div>
    </div>
  )
}

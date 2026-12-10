// Installing the PWA. Chrome/Edge on Android fire `beforeinstallprompt`, which we keep so a button
// can open the real install dialog. iOS has no such event: people add the app via Share → Add to Home Screen.
import { isStandalone } from './analytics'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

export function listenForInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    listeners.forEach((l) => l())
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    listeners.forEach((l) => l())
  })
}

export const canPrompt = () => deferred !== null
export function onInstallChange(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferred) return 'unavailable'
  const e = deferred
  deferred = null
  await e.prompt()
  return (await e.userChoice).outcome
}

export type Platform = 'ios' | 'android' | 'desktop'
export function platform(ua: string = navigator.userAgent): Platform {
  // iPadOS reports itself as a Mac; touch points give it away
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  return 'desktop'
}

/** Ask to install only in a phone browser, and only once the app isn't already running installed. */
export const shouldOfferInstall = () => !isStandalone() && platform() !== 'desktop'

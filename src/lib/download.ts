// Hands a calendar file to the person. Browser APIs only; the file is built on the device and goes nowhere else.

/**
 * Installed app on a phone: the share sheet (it offers the calendar). Everywhere else: a normal download.
 * Returns what happened, so the screen can say what to do if nothing opened.
 */
export async function saveCalendarFile(name: string, text: string, installed: boolean): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const type = 'text/calendar;charset=utf-8'
  if (installed) {
    try {
      const file = new File([text], name, { type })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name })
        return 'shared'
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      // any other failure: fall through to a download
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}

/** Where the app lives, with a trailing slash (for links inside calendar events). */
export const appBaseUrl = () => `${window.location.origin}${import.meta.env.BASE_URL}`

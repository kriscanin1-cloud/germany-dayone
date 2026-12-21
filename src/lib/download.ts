// Hands a calendar file to the person. Browser APIs only; the file is built on the device and goes nowhere else.

/**
 * A normal file download. (The share sheet was tried first: on iPhone it offers WhatsApp and Files,
 * not Calendar. A downloaded .ics opens the calendar prompt.)
 */
export function saveCalendarFile(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Where the app lives, with a trailing slash (for links inside calendar events). */
export const appBaseUrl = () => `${window.location.origin}${import.meta.env.BASE_URL}`

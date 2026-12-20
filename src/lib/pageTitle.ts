import { screenOf, type Screen } from './screen'
import { t, type Key } from './i18n'

const APP = 'Day One Germany'

/** Which UI string names each screen in the browser title. A task card and a topic page set their own title. */
const TITLE_KEYS: Partial<Record<Screen, Key>> = {
  plan: 'timeline.title',
  topics: 'topics.title',
  discover: 'discover.title',
  entitled: 'entitled.title',
  people: 'people.title',
  people_new: 'people.title',
  me: 'me.title',
  about: 'about.title',
  glossary: 'glossary.title',
  search: 'search.title',
}

/** Text for document.title, so a screen reader and the browser history say where the person is. Null = leave it to the screen. */
export function pageTitle(pathname: string): string | null {
  const screen = screenOf(pathname)
  if (screen === 'task' || screen === 'topic') return null
  const key = screen && TITLE_KEYS[screen]
  return key ? `${t(key)} · ${APP}` : APP
}

export const withApp = (title: string) => `${title} · ${APP}`

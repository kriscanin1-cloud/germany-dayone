/**
 * Coarse screen name for the `screen_viewed` event: the route without ids,
 * e.g. '/task/anmeldung' → 'task', '/topics/housing' → 'topic', '/discover/city' → 'discover_city'. Unknown paths → null.
 */
const SCREENS = ['plan', 'task', 'topics', 'topic', 'entitled', 'discover', 'people', 'people_new', 'me', 'about', 'discover_personalise', 'discover_city', 'glossary', 'search'] as const
export type Screen = (typeof SCREENS)[number]

export function screenOf(pathname: string): Screen | null {
  const [a, b] = pathname.split('/').filter(Boolean)
  if (!a) return null
  // ids never go into the name: '/task/anmeldung' → 'task', '/topics/housing' → 'topic'
  const name = a === 'task' ? 'task' : a === 'topics' && b ? 'topic' : b ? `${a}_${b}` : a
  return (SCREENS as readonly string[]).includes(name) ? (name as Screen) : null
}

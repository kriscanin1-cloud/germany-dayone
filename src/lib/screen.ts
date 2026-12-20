/**
 * Coarse screen name for the `screen_viewed` event: the route without ids,
 * e.g. '/task/anmeldung' → 'task', '/discover/city' → 'discover_city'. Unknown paths → null.
 */
const SCREENS = ['timeline', 'task', 'entitled', 'people', 'people_new', 'me', 'about', 'discover_personalise', 'discover_city', 'glossary', 'search'] as const
export type Screen = (typeof SCREENS)[number]

export function screenOf(pathname: string): Screen | null {
  const [a, b] = pathname.split('/').filter(Boolean)
  if (!a) return null
  const name = a === 'task' ? 'task' : b ? `${a}_${b}` : a
  return (SCREENS as readonly string[]).includes(name) ? (name as Screen) : null
}

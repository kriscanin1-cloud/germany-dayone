/** Menu items, left to right. Words appears only when there are words to show. */
export type Tab = 'plan' | 'topics' | 'discover' | 'glossary' | 'me'

/**
 * Which menu item is lit for a screen. A card page belongs to the item it was opened from
 * (`from: 'topics'` in the link state), and to Plan when opened any other way, e.g. from a link someone sent.
 */
export function tabFor(pathname: string, from?: string): Tab | null {
  const [a] = pathname.split('/').filter(Boolean)
  switch (a) {
    case 'plan':
    case 'timeline':
      return 'plan'
    case 'task':
      return from === 'topics' ? 'topics' : 'plan'
    case 'topics':
    case 'entitled':
      return 'topics'
    case 'discover':
    case 'people':
      return 'discover'
    case 'glossary':
      return 'glossary'
    case 'me':
      return 'me'
    default:
      return null
  }
}

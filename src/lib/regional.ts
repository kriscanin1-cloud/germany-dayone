// Regional words: greetings, food and everyday words that belong to a city or a state.
import { SHOW_DRAFTS } from './content'
import { fold, spelledOut } from './glossary'
import type { RegionalWord, RegionalWordKind, StateCode } from './types'

/**
 * src/content/regional.de.json: { "words": RegionalWord[] }. Read through a glob so the app still builds
 * while the file does not exist yet; then there are no words and the sections are hidden.
 */
const files = import.meta.glob<{ words: RegionalWord[] }>('../content/regional.de.json', { eager: true, import: 'default' })
const allWords: RegionalWord[] = Object.values(files).flatMap((f) => f.words ?? [])

/** Words shown in the app: drafts only where drafts are shown. */
export const regionalWords: RegionalWord[] = allWords.filter((x) => SHOW_DRAFTS || x.status === 'verified')

const KINDS: RegionalWordKind[] = ['greeting', 'food', 'transport', 'everyday']
const byKind = (a: RegionalWord, b: RegionalWord) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind)

/**
 * Words for a place: the city's words first, then the state's, each part ordered by kind
 * (greeting, food, transport, everyday) and otherwise as in the file. No city and no state → none.
 */
export function wordsFor(words: RegionalWord[], cityId?: string, state?: StateCode): RegionalWord[] {
  const city = cityId ? words.filter((x) => x.cities?.includes(cityId)) : []
  const inCity = new Set(city)
  const region = state ? words.filter((x) => !inCity.has(x) && x.states?.includes(state)) : []
  return [...city.sort(byKind), ...region.sort(byKind)]
}

/** Same matching as the glossary search: case and umlauts ignored, in word, meaning and use. */
export function searchWords(words: RegionalWord[], query: string): RegionalWord[] {
  const q = fold(query.trim())
  if (!q) return words
  return words.filter((x) => {
    const text = [x.word, x.meaning.en, x.use.en].join('\n')
    return fold(text).includes(q) || spelledOut(text).includes(q)
  })
}

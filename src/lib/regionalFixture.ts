// A few made-up regional words. For tests and a local look only: not content, never shipped
// (imported by test files, not by the app).
import type { RegionalWord } from './types'

const base = { lastVerified: '2026-12-01', sources: ['https://example.org/source'], status: 'verified' as const }

export const fixtureWords: RegionalWord[] = [
  { ...base, id: 'fx-state-food', word: 'Fixture state food', kind: 'food', states: ['DE-BE'], meaning: { en: 'Fixture: a state word.' }, use: { en: 'Fixture: in a bakery.' } },
  { ...base, id: 'fx-city-everyday', word: 'Fixture city everyday', kind: 'everyday', cities: ['berlin'], meaning: { en: 'Fixture: an everyday word.' }, use: { en: 'Fixture: anywhere.' } },
  { ...base, id: 'fx-city-greeting', word: 'Fixture hello', say: 'fix-chur', kind: 'greeting', cities: ['berlin'], meaning: { en: 'Fixture: hello.' }, use: { en: 'Fixture: any time of day.' }, avoid: { en: 'Fixture: not in a formal letter.' }, example: { en: 'Fixture: "Hello, two rolls please."' } },
  { ...base, id: 'fx-both', word: 'Fixture city and state', kind: 'transport', cities: ['berlin'], states: ['DE-BE'], region: { en: 'Fixture region' }, meaning: { en: 'Fixture: a train word.' }, use: { en: 'Fixture: on the platform.' } },
  { ...base, id: 'fx-other-city', word: 'Fixture other city', kind: 'greeting', cities: ['muenchen'], states: ['DE-BY'], meaning: { en: 'Fixture: hello elsewhere.' }, use: { en: 'Fixture: elsewhere.' } },
  { ...base, id: 'fx-draft', word: 'Fixture draft', kind: 'greeting', cities: ['berlin'], status: 'draft', meaning: { en: 'Fixture: a draft.' }, use: { en: 'Fixture.' } },
]

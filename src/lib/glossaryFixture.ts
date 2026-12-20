// A few made-up glossary entries. For tests and a local look only: not content, never shipped
// (imported by test files, not by the app).
import type { Term } from './types'

const base = { lastVerified: '2026-12-01', sources: ['https://example.org/source'], status: 'verified' as const }

export const fixtureTerms: Term[] = [
  { ...base, id: 'kuendigung', term: 'Kündigung', say: 'KUEN-dee-goong', short: { en: 'Fixture: ending a contract.' }, explain: { en: 'Fixture text about notice.' }, seeAlso: ['anmeldung'] },
  { ...base, id: 'anmeldung', term: 'Anmeldung', say: 'AHN-mel-doong', short: { en: 'Fixture: registering your address.' }, explain: { en: 'Fixture text about the Bürgeramt.' }, tasks: ['anmeldung'], lastVerified: '2026-11-15' },
  { ...base, id: 'uebergabe', term: 'Übergabe', short: { en: 'Fixture: handing over a flat.' }, explain: { en: 'Fixture text with a Straße in it.' } },
  { ...base, id: 'aerztin', term: 'Ärztin', short: { en: 'Fixture: a doctor.' }, explain: { en: 'Fixture text.' } },
  { ...base, id: 'sim-karte', term: 'SIM-Karte', short: { en: 'Fixture: SIM card.' }, explain: { en: 'Fixture text.' } },
  { ...base, id: 'draft-word', term: 'Entwurf', status: 'draft', short: { en: 'Fixture: a draft.' }, explain: { en: 'Fixture text.' } },
]

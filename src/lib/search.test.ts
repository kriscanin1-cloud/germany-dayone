import { describe, expect, it } from 'vitest'
import { buildIndex, hitsBucket, matchingIds, runSearch, textsOf, tokens, W, type SearchDoc } from './search'

const doc = (id: string, title: string, short = '', body = ''): SearchDoc => ({
  kind: 'task',
  id,
  title,
  fields: [
    { text: short, weight: W.short },
    { text: body, weight: W.body },
  ],
})

const docs = [
  doc('anmeldung', 'Register your address', 'Anmeldung at the Bürgeramt', 'Bring your passport and the landlord confirmation.'),
  doc('sim', 'Get a German SIM card', 'Prepaid is the easiest way', 'You can top up in any supermarket. Registration of the SIM needs ID.'),
  doc('kuendigung', 'Cancel a contract', 'Kündigung in writing', 'Send it by post. Keep the proof.'),
  doc('strasse', 'Your street name', 'Die Straße on letters', ''),
]
const index = buildIndex(docs)
const ids = (q: string) => runSearch(index, q).map((h) => h.doc.id)

describe('search', () => {
  it('ignores case and finds part of a word', () => {
    expect(ids('ANMELD')).toEqual(['anmeldung'])
    expect(ids('sim')).toEqual(['sim'])
  })
  it('finds umlauts by their plain and spelled-out forms', () => {
    expect(ids('kundigung')).toEqual(['kuendigung'])
    expect(ids('kuendigung')).toEqual(['kuendigung'])
    expect(ids('Kündigung')).toEqual(['kuendigung'])
    expect(ids('strasse')).toEqual(['strasse'])
    expect(ids('buergeramt')).toEqual(['anmeldung'])
  })
  it('needs every word of the query, in any order', () => {
    expect(ids('passport landlord')).toEqual(['anmeldung'])
    expect(ids('landlord passport')).toEqual(['anmeldung'])
    expect(ids('passport banana')).toEqual([])
  })
  it('puts a title hit above a short-text hit above a long-text hit', () => {
    // 'registration' is in the body of sim; 'register' is in the title of anmeldung
    expect(ids('regist')).toEqual(['anmeldung', 'sim'])
    expect(runSearch(index, 'prepaid')[0].doc.id).toBe('sim')
  })
  it('scores the start of a word above the middle of one', () => {
    const i = buildIndex([doc('a', 'Pastry shop'), doc('b', 'Apartment')])
    expect(runSearch(i, 'part').map((h) => h.doc.id)).toEqual(['b'])
    const j = buildIndex([doc('x', 'Some apartment'), doc('y', 'Part time job')])
    expect(runSearch(j, 'part').map((h) => h.doc.id)).toEqual(['y', 'x'])
  })
  it('keeps the order of the index for equal scores', () => {
    const i = buildIndex([doc('1', 'Tax number'), doc('2', 'Tax class'), doc('3', 'Tax return')])
    expect(runSearch(i, 'tax').map((h) => h.doc.id)).toEqual(['1', '2', '3'])
  })
  it('lets a long German compound match words written apart', () => {
    const i = buildIndex([doc('s', 'Semester ticket for students'), doc('t', 'Tax ID')])
    expect(runSearch(i, 'semesterticket').map((h) => h.doc.id)).toEqual(['s'])
    expect(runSearch(i, 'xid')).toEqual([])
  })
  it('gives nothing for an empty or punctuation-only query', () => {
    expect(ids('')).toEqual([])
    expect(ids('   ')).toEqual([])
    expect(ids('?!')).toEqual([])
  })
  it('returns the matching ids as a set', () => {
    expect(matchingIds(index, 'contract')).toEqual(new Set(['kuendigung']))
  })
})

describe('helpers', () => {
  it('splits a query into folded words', () => {
    expect(tokens('  Müller-Straße, 2 ')).toEqual(['muller', 'strasse', '2'])
  })
  it('buckets the number of results without anything typed', () => {
    expect([0, 1, 5, 6, 40].map(hitsBucket)).toEqual(['0', '1-5', '1-5', '6+', '6+'])
  })
  it('collects English text but not ids, links or settings', () => {
    const card = {
      id: 'anmeldung',
      category: 'status',
      title: { en: 'Register' },
      steps: [{ en: 'Go there', where: { en: 'Bürgeramt' } }],
      next: ['sim-card'],
      links: [{ label: { en: 'Official page' }, url: 'https://example.org', official: true }],
      deadline: { offsetDays: 3, hard: true },
    }
    expect(textsOf(card)).toEqual(['Register', 'Go there', 'Bürgeramt', 'Official page'])
  })
})

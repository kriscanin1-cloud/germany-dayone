// A card that uses every new field. For tests only: it is not content and never shipped
// (it is imported by test files, not by the app).
import type { Task } from './types'

const base = {
  documents: [], deadline: { offsetDays: 3, hard: false }, links: [], lastVerified: '2026-12-01',
  sources: ['https://example.org/source'], status: 'verified' as const,
}

export const fixtureTask: Task = {
  ...base,
  id: 'fixture-sim',
  category: 'everyday',
  block: 'B07',
  volatility: 'high',
  reviewBy: '2027-03-01',
  title: { en: 'Fixture: get a SIM card' },
  summary: { en: 'A made-up card that uses every new field.' },
  why: { en: 'To check how the card looks.' },
  appliesTo: { purposes: 'all' },
  dependsOn: [],
  terms: ['sim-karte'],
  steps: [
    { en: 'Pick a network and buy the SIM.', where: { en: 'Any supermarket checkout' }, when: { en: 'On the day you arrive' }, cost: { en: 'about €10' } },
    { en: 'Activate it online.', when: { en: 'Same evening' } },
    { en: 'A step with nothing extra.' },
  ],
  choices: {
    title: { en: 'Where to buy' },
    intro: { en: 'Three ways, in the order we checked them.' },
    criteria: [
      { id: 'easiest', label: { en: 'Easiest' } },
      { id: 'cheapest', label: { en: 'Best value' } },
    ],
    verdicts: [
      { criterion: 'cheapest', item: 'Discounter SIM', why: { en: 'Lowest price for the first month.' } },
      { criterion: 'easiest', item: 'Phone shop (Partner)', why: { en: 'Done in the shop, no ID check at home.' } },
    ],
    items: [
      { name: 'Phone shop (Partner)', tag: { en: 'Postpaid or prepaid' }, pros: [{ en: 'Help in English' }], cons: [{ en: 'Higher price' }], url: 'https://example.org/shop', price: { en: '€20 for 4 weeks' }, needs: [{ en: 'passport' }, { en: 'address in Germany' }], sponsored: true },
      { name: 'Discounter SIM', tag: { en: 'Prepaid · supermarket' }, pros: [{ en: 'Cheap' }], cons: [{ en: 'Only in German' }], url: 'https://example.org/discounter', price: { en: '€10 for 4 weeks' } },
      { name: 'eSIM app', tag: { en: 'No plastic card' }, pros: [{ en: 'Works at once' }], cons: [{ en: 'Needs a newer phone' }], url: 'https://example.org/esim', needs: [{ en: 'passport' }] },
    ],
    note: { en: 'Prices differ by region.' },
    asOf: '2026-12-15',
  },
  pitfalls: [{ en: 'Street sellers who ask for a deposit.' }, { en: 'Contracts that renew by themselves.' }],
  ifItGoesWrong: [{ en: 'SIM not accepted: ask the shop to check the ID type.' }],
  tips: [{ en: 'Keep the receipt.' }],
  next: ['fixture-bank', 'fixture-draft', 'fixture-eu-only', 'missing-card', 'fixture-sim', 'fixture-bank'],
}

/** Cards that `next` points to, to test the filtering. */
export const fixtureOthers: Task[] = [
  { ...base, id: 'fixture-bank', category: 'money', title: { en: 'Fixture: bank' }, summary: { en: 's' }, why: { en: 'w' }, steps: [{ en: 'x' }], dependsOn: [], appliesTo: { purposes: 'all' } },
  { ...base, id: 'fixture-draft', status: 'draft', category: 'money', title: { en: 'Fixture: draft' }, summary: { en: 's' }, why: { en: 'w' }, steps: [{ en: 'x' }], dependsOn: [], appliesTo: { purposes: 'all' } },
  { ...base, id: 'fixture-eu-only', category: 'money', title: { en: 'Fixture: EU only' }, summary: { en: 's' }, why: { en: 'w' }, steps: [{ en: 'x' }], dependsOn: [], appliesTo: { purposes: 'all', euCitizen: true } },
]

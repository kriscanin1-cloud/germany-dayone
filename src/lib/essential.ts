// Cards marked `essential` are the ones a person must not miss. Personalisation may hide what is not for them,
// but only legal facts (purpose, citizenship, status, state, city) may hide an essential card, never an answer about
// household, housing, driving or German level. These helpers prove it over every combination of answers.
import questionnaire from '../content/questionnaire.json'
import places from '../content/places.de.json'
import { applies } from './engine'
import type { AppliesTo, Profile, Task } from './types'

type Option = { id: string }
const options = (id: string): string[] => (questionnaire.questions.find((q) => q.id === id)?.options as Option[] | undefined)?.map((o) => o.id) ?? []

/** The rule with every answer-based condition (`match`) removed, here and in `anyOf`: what the legal facts alone say. */
export function legalOnly(rule: AppliesTo): AppliesTo {
  const { match: _match, anyOf, ...rest } = rule
  return { ...rest, ...(anyOf ? { anyOf: anyOf.map(legalOnly) } : {}) }
}

const PLACES: Pick<Profile, 'state' | 'cityId'>[] = [
  { state: 'DE-BE', cityId: 'berlin' },
  { state: 'DE-BY', cityId: 'muenchen' },
  { state: 'DE-SN', cityId: 'leipzig' },
  { state: 'DE-NW' }, // a state with no city picked
]

/**
 * Every combination of the questionnaire answers that decide who sees a card, also with optional answers missing.
 * Non-EU people also have a status and a driving answer; EU people have neither (the questionnaire does not ask them).
 */
export function profileGrid(): Profile[] {
  const out: Profile[] = []
  const cities = new Set(places.cities.map((c) => c.id))
  const opt = <T,>(list: T[]): (T | undefined)[] => [undefined, ...list]
  for (const purpose of options('purpose') as Profile['purpose'][])
    for (const citizenship of options('citizenship') as NonNullable<Profile['citizenship']>[]) {
      const eu = citizenship === 'eu'
      for (const status of eu ? [undefined] : opt(options('status') as NonNullable<Profile['status']>[]))
        for (const drives of eu ? [undefined] : opt(options('drives')))
          for (const housing of opt(options('housing')))
            for (const household of opt(options('household')))
              for (const germanLevel of opt(options('german_level')))
                for (const place of PLACES) {
                  if (place.cityId && !cities.has(place.cityId)) throw new Error(`unknown city ${place.cityId}`)
                  out.push({ purpose, eu, citizenship, status, arrival: '2026-10-01', ...place, housing, household, germanLevel, drives })
                }
    }
  return out
}

/** Profiles for which the legal facts say the card applies, but an answer hides it. Empty = the card is safe. */
export function hiddenByAnswers(task: Task, grid: Profile[] = profileGrid()): Profile[] {
  const legal = legalOnly(task.appliesTo)
  return grid.filter((p) => applies(legal, p) && !applies(task.appliesTo, p))
}

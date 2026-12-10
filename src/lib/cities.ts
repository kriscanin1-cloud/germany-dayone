import raw from '../content/cities.de.json'
import type { T } from './types'

export interface CitySection {
  id: string
  title: T
  body: T
  facts?: { label: T; value: T }[]
}
export interface CityGuide {
  name: string
  tagline: string
  sections: CitySection[]
  sources: string[]
  lastVerified: string
}

const guides = raw.cities as Record<string, CityGuide>

/** The guide for the person's city, if we have one (pilot cities only for now). */
export function cityGuide(cityId?: string): CityGuide | undefined {
  return cityId ? guides[cityId] : undefined
}
export const guideCityIds = Object.keys(guides)

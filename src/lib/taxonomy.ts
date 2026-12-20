// Topics and kinds. Which topic a card or benefit belongs to, and whether a card is an action or a guide,
// lives in src/content/taxonomy.json (joined by id), so the card files stay exactly as the author wrote them.
import taxonomyJson from '../content/taxonomy.json'
import topicsJson from '../content/topics.json'
import type { T } from './types'

/** action = the person has to do, apply, choose or check something; guide = rules, rights and tips, good to know */
export type Kind = 'action' | 'guide'
export const KINDS: readonly Kind[] = ['action', 'guide']

export interface Topic {
  id: string
  title: T
  intro: T
}

export interface Taxonomy {
  tasks: Record<string, { topic: string; kind: Kind }>
  benefits: Record<string, { topic: string }>
}

export const topics = topicsJson.topics as Topic[]
export const taxonomy = taxonomyJson as unknown as Taxonomy

/** A card without an entry counts as an action in no topic: content check 12 makes sure that does not happen. */
export const kindOf = (id: string, tax: Taxonomy = taxonomy): Kind => tax.tasks[id]?.kind ?? 'action'
export const topicOfTask = (id: string, tax: Taxonomy = taxonomy): string | undefined => tax.tasks[id]?.topic
export const topicOfBenefit = (id: string, tax: Taxonomy = taxonomy): string | undefined => tax.benefits[id]?.topic

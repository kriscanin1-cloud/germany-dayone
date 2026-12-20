// What the plan and the topic screens show, as pure functions over the plan the engine already made.
import type { PlannedTask } from './engine'
import { kindOf, topicOfBenefit, topicOfTask, type Taxonomy, type Topic } from './taxonomy'
import type { Entitlement } from './types'

/** Actions (to do) and guides (good to know), in the order of the plan. A card with no entry counts as an action. */
export function splitByKind(plan: PlannedTask[], tax: Taxonomy): { actions: PlannedTask[]; guides: PlannedTask[] } {
  const actions: PlannedTask[] = []
  const guides: PlannedTask[] = []
  for (const p of plan) (kindOf(p.task.id, tax) === 'guide' ? guides : actions).push(p)
  return { actions, guides }
}

export interface TopicContent {
  actions: PlannedTask[]
  guides: PlannedTask[]
  /** benefits for this person in this topic */
  benefits: Entitlement[]
}

/** Everything one topic holds for this person: their cards by kind, and the benefits that apply to them. */
export function topicContent(topicId: string, plan: PlannedTask[], benefits: Entitlement[], tax: Taxonomy): TopicContent {
  const { actions, guides } = splitByKind(plan.filter((p) => topicOfTask(p.task.id, tax) === topicId), tax)
  return { actions, guides, benefits: benefits.filter((b) => topicOfBenefit(b.id, tax) === topicId) }
}

export interface TopicSummary {
  topic: Topic
  /** actions not done yet */
  open: number
  actions: number
  guides: number
  benefits: number
}

/** One line per topic for the Topics home; topics with nothing for this person are left out. */
export function topicSummaries(topics: Topic[], plan: PlannedTask[], benefits: Entitlement[], tax: Taxonomy): TopicSummary[] {
  return topics
    .map((topic) => {
      const c = topicContent(topic.id, plan, benefits, tax)
      return { topic, open: c.actions.filter((p) => !p.done).length, actions: c.actions.length, guides: c.guides.length, benefits: c.benefits.length }
    })
    .filter((s) => s.actions + s.guides + s.benefits > 0)
}

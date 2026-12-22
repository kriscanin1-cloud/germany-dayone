// What the task card shows, decided in pure functions (no React) so it can be unit-tested.
import { applies, isParked } from './engine'
import type { ChoiceCriterion, ChoiceItem, ChoiceVerdict, Choices, Profile, Step, Task } from './types'

/** The optional extras under a step, in the order they are shown. Empty fields are left out. */
export const STEP_EXTRAS = ['where', 'when', 'cost'] as const
export type StepExtra = (typeof STEP_EXTRAS)[number]

export function stepExtras(step: Step): { kind: StepExtra; text: string }[] {
  return STEP_EXTRAS.flatMap((kind) => {
    const text = step[kind]?.en?.trim()
    return text ? [{ kind, text }] : []
  })
}

/** Anchor id for a choice, made from its name, e.g. "Lidl Connect" → "choice-lidl-connect". */
export function choiceAnchor(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `choice-${slug || 'item'}`
}

/**
 * Verdict cards: one per verdict, in the order of `criteria`.
 * A verdict whose criterion is not in `criteria` is skipped (a content check reports it).
 */
export function verdictCards(choices: Choices): { criterion: ChoiceCriterion; verdict: ChoiceVerdict; anchor: string }[] {
  const criteria = choices.criteria ?? []
  return criteria.flatMap((criterion) =>
    (choices.verdicts ?? [])
      .filter((v) => v.criterion === criterion.id)
      .map((verdict) => ({ criterion, verdict, anchor: choiceAnchor(verdict.item) })),
  )
}

/**
 * The choices exactly in the order of the file. Nothing is sorted and nothing is moved up:
 * a partner (`sponsored`) only gets a label.
 */
export function choiceRows(choices: Choices): { item: ChoiceItem; anchor: string; partner: boolean }[] {
  return choices.items.map((item) => ({ item, anchor: choiceAnchor(item.name), partner: item.sponsored === true }))
}

export const hasPartner = (choices: Choices): boolean => choices.items.some((i) => i.sponsored === true)

/**
 * "After this": the cards named in `next` that exist, apply to this profile and are visible in the plan
 * (a draft is only linked where drafts are shown). Order as in the file, no repeats, never the card itself.
 */
export function nextCards(task: Task, all: Task[], profile: Profile, showDrafts: boolean): Task[] {
  const byId = new Map(all.map((t) => [t.id, t]))
  const seen = new Set<string>([task.id])
  const out: Task[] = []
  for (const id of task.next ?? []) {
    const t = byId.get(id)
    if (!t || seen.has(id)) continue
    seen.add(id)
    if ((showDrafts || t.status === 'verified') && applies(t.appliesTo, profile) && !isParked(t, profile)) out.push(t)
  }
  return out
}

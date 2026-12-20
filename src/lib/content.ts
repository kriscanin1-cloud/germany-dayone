import scenarioJson from '../content/first30days.de.json'
import placesJson from '../content/places.de.json'
import type { City, Scenario, State, Task } from './types'

const base = scenarioJson as unknown as Scenario

/**
 * More cards live in src/content/tasks/*.json, one file per batch: { "tasks": Task[] }.
 * Files are read in name order and appended after the cards in first30days.de.json.
 * If the folder is empty or missing, the app works as before.
 */
const extraFiles = import.meta.glob<{ tasks: Task[] }>('../content/tasks/*.json', { eager: true, import: 'default' })
/** cards per file, keyed by path — lets checks name the file a card came from */
export const extraTaskFiles: Record<string, Task[]> = Object.fromEntries(
  Object.keys(extraFiles)
    .sort()
    .map((path) => [path, extraFiles[path].tasks ?? []]),
)
export const extraTasks: Task[] = Object.values(extraTaskFiles).flat()

export const scenario: Scenario = { ...base, tasks: [...base.tasks, ...extraTasks] }
export const states = placesJson.states as State[]
export const cities = placesJson.cities as City[]

/**
 * Drafts are hidden in production unless VITE_SHOW_DRAFTS=true.
 * In local development they are always shown, with a DRAFT badge.
 */
export const SHOW_DRAFTS = import.meta.env.DEV || import.meta.env.VITE_SHOW_DRAFTS === 'true'

/** True while any task, benefit or milestone is still in review — the pilot banner shows only then. */
export const HAS_DRAFTS = [...scenario.tasks, ...scenario.entitlements, ...(scenario.milestones ?? [])].some((x) => x.status === 'draft')

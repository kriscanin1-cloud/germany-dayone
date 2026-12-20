import { describe, expect, it } from 'vitest'
import { activities, eligibleActivities, suggestions } from './activities'

const place = { state: 'DE-BE' as const, cityId: 'berlin' }
const today = new Date(2026, 9, 15)

describe('eligible ideas', () => {
  it('leaves out removed ideas', () => {
    const all = eligibleActivities(place, [], today)
    expect(all.length).toBeGreaterThan(5)
    const gone = all[0].id
    expect(eligibleActivities(place, [gone], today).some((a) => a.id === gone)).toBe(false)
  })
  it('leaves out ideas for another place or another season', () => {
    const ids = new Set(eligibleActivities(place, [], today).map((a) => a.id))
    const elsewhere = activities.find((a) => a.where && !a.where.states?.includes('DE-BE') && !a.where.cities?.includes('berlin'))
    if (elsewhere) expect(ids.has(elsewhere.id)).toBe(false)
    const winterOnly = activities.find((a) => a.months && !a.months.includes(10))
    if (winterOnly && !winterOnly.where) expect(ids.has(winterOnly.id)).toBe(false)
  })
  it('holds everything that Discover shows, and more (Discover shows ten per category)', () => {
    const ids = new Set(eligibleActivities(place, [], today).map((a) => a.id))
    const shown = Object.values(suggestions(place, 'seed', [], today)).flat()
    expect(shown.every((s) => ids.has(s.activity.id))).toBe(true)
    expect(ids.size).toBeGreaterThanOrEqual(shown.length)
  })
})

import { describe, expect, it } from 'vitest'
import { screenOf } from './screen'

describe('screen name for analytics', () => {
  it('drops ids and joins sub-routes', () => {
    expect(screenOf('/plan')).toBe('plan')
    expect(screenOf('/discover')).toBe('discover')
    expect(screenOf('/topics')).toBe('topics')
    expect(screenOf('/topics/housing')).toBe('topic')
    expect(screenOf('/task/anmeldung')).toBe('task')
    expect(screenOf('/people/new')).toBe('people_new')
    expect(screenOf('/discover/city')).toBe('discover_city')
    expect(screenOf('/glossary')).toBe('glossary')
    expect(screenOf('/search')).toBe('search')
  })
  it('ignores unknown paths', () => {
    expect(screenOf('/')).toBeNull()
    expect(screenOf('/somewhere/else')).toBeNull()
    expect(screenOf('/timeline')).toBeNull() // redirected to /plan or /discover
  })
})

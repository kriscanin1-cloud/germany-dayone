import { describe, expect, it } from 'vitest'
import { screenOf } from './screen'

describe('screen name for analytics', () => {
  it('drops ids and joins sub-routes', () => {
    expect(screenOf('/timeline')).toBe('timeline')
    expect(screenOf('/task/anmeldung')).toBe('task')
    expect(screenOf('/people/new')).toBe('people_new')
    expect(screenOf('/discover/city')).toBe('discover_city')
    expect(screenOf('/glossary')).toBe('glossary')
    expect(screenOf('/search')).toBe('search')
  })
  it('ignores unknown paths', () => {
    expect(screenOf('/')).toBeNull()
    expect(screenOf('/somewhere/else')).toBeNull()
  })
})

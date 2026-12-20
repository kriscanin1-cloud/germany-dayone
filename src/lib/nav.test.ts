import { describe, expect, it } from 'vitest'
import { tabFor } from './nav'

describe('menu item for a screen', () => {
  it('lights the item a screen belongs to', () => {
    expect(tabFor('/plan')).toBe('plan')
    expect(tabFor('/timeline')).toBe('plan')
    expect(tabFor('/topics')).toBe('topics')
    expect(tabFor('/topics/housing')).toBe('topics')
    expect(tabFor('/entitled')).toBe('topics')
    expect(tabFor('/discover')).toBe('discover')
    expect(tabFor('/discover/city')).toBe('discover')
    expect(tabFor('/people/new')).toBe('discover')
    expect(tabFor('/glossary')).toBe('glossary')
    expect(tabFor('/me')).toBe('me')
  })
  it('keeps a card under the item it was opened from', () => {
    expect(tabFor('/task/anmeldung')).toBe('plan')
    expect(tabFor('/task/anmeldung', 'topics')).toBe('topics')
    expect(tabFor('/task/anmeldung', 'something else')).toBe('plan')
  })
  it('lights nothing on other screens', () => {
    expect(tabFor('/search')).toBeNull()
    expect(tabFor('/about')).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { pageTitle, withApp } from './pageTitle'

describe('page title', () => {
  it('names the screen and the app', () => {
    expect(pageTitle('/plan')).toBe('Your plan · Day One Germany')
    expect(pageTitle('/topics')).toBe('Topics · Day One Germany')
    expect(pageTitle('/glossary')).toBe('German words · Day One Germany')
    expect(pageTitle('/people/new')).toBe('People · Day One Germany')
  })
  it('falls back to the app name for screens without a name', () => {
    expect(pageTitle('/discover/city')).toBe('Day One Germany')
    expect(pageTitle('/nowhere')).toBe('Day One Germany')
  })
  it('leaves a task card to set its own title', () => {
    expect(pageTitle('/task/anmeldung')).toBeNull()
    expect(pageTitle('/topics/housing')).toBeNull()
    expect(withApp('Register your address')).toBe('Register your address · Day One Germany')
  })
})

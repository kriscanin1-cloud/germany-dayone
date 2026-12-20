import { describe, expect, it } from 'vitest'
import { kindOf, topicOfBenefit, topicOfTask, topics, type Taxonomy } from './taxonomy'

const tax: Taxonomy = { tasks: { a: { topic: 'housing', kind: 'guide' } }, benefits: { b: { topic: 'study' } } }

describe('taxonomy lookups', () => {
  it('reads topic and kind by id', () => {
    expect(topicOfTask('a', tax)).toBe('housing')
    expect(kindOf('a', tax)).toBe('guide')
    expect(topicOfBenefit('b', tax)).toBe('study')
  })
  it('treats a card without an entry as an action in no topic', () => {
    expect(kindOf('missing', tax)).toBe('action')
    expect(topicOfTask('missing', tax)).toBeUndefined()
    expect(topicOfBenefit('missing', tax)).toBeUndefined()
  })
  it('has topics with an English title and intro', () => {
    expect(topics.length).toBeGreaterThanOrEqual(6)
    for (const x of topics) {
      expect(x.title.en.length, x.id).toBeGreaterThan(0)
      expect(x.intro.en.length, x.id).toBeGreaterThan(0)
    }
  })
})

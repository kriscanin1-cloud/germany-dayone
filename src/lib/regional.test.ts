import { describe, expect, it } from 'vitest'
import { fixtureWords } from './regionalFixture'
import { searchWords, wordsFor } from './regional'

const ids = (xs: { id: string }[]) => xs.map((x) => x.id)
const verified = fixtureWords.filter((x) => x.status === 'verified')

describe('regional words for a place', () => {
  it('puts the city words before the state words, each part by kind', () => {
    expect(ids(wordsFor(verified, 'berlin', 'DE-BE'))).toEqual(['fx-city-greeting', 'fx-both', 'fx-city-everyday', 'fx-state-food'])
  })
  it('lists a word for both the city and the state once', () => {
    expect(ids(wordsFor(verified, 'berlin', 'DE-BE')).filter((x) => x === 'fx-both')).toHaveLength(1)
  })
  it('gives state words to a person with only a state', () => {
    expect(ids(wordsFor(verified, undefined, 'DE-BE'))).toEqual(['fx-state-food', 'fx-both'])
  })
  it('is empty without a city and a state', () => {
    expect(wordsFor(verified)).toEqual([])
  })
  it('leaves out the words of another city', () => {
    expect(ids(wordsFor(verified, 'berlin', 'DE-BE'))).not.toContain('fx-other-city')
    expect(ids(wordsFor(verified, 'leipzig', 'DE-SN'))).toEqual([])
  })
  it('does not change the list it was given', () => {
    const copy = [...verified]
    wordsFor(verified, 'berlin', 'DE-BE')
    expect(verified).toEqual(copy)
  })
})

describe('regional word search', () => {
  it('ignores case and finds words by meaning', () => {
    expect(ids(searchWords(verified, 'FIXTURE HELLO'))).toEqual(['fx-city-greeting'])
    expect(ids(searchWords(verified, 'train word'))).toEqual(['fx-both'])
    expect(searchWords(verified, ' ')).toEqual(verified)
  })
})

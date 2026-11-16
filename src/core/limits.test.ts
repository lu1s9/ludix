import { describe, expect, it } from 'vitest'
import {
  fitToLimit,
  imageWeight,
  largerWordSearchSize,
  limitState,
  LIMITS,
  showsCounter,
  wordSearchMax,
  wordSearchSizeFor,
} from './limits'

describe('limitState', () => {
  it('is near from 80 % of the maximum and full at the maximum', () => {
    expect(limitState(6, 12)).toBe('ok')
    expect(limitState(9, 12)).toBe('ok')
    expect(limitState(10, 12)).toBe('near')
    expect(limitState(11, 12)).toBe('near')
    expect(limitState(12, 12)).toBe('full')
  })

  it('stays full when an older activity is already over the maximum', () => {
    expect(limitState(14, 12)).toBe('full')
  })
})

describe('showsCounter', () => {
  it('shows the character counter from 90 % of the maximum', () => {
    expect(showsCounter(71, 80)).toBe(false)
    expect(showsCounter(72, 80)).toBe(true)
    expect(showsCounter(74, 80)).toBe(true)
    expect(showsCounter(95, 80)).toBe(true)
  })
})

describe('word search limit', () => {
  it('depends on the size of the grid', () => {
    expect(wordSearchMax(8)).toBe(8)
    expect(wordSearchMax(10)).toBe(10)
    expect(wordSearchMax(14)).toBe(15)
    expect(wordSearchMax(16)).toBe(18)
  })

  it('offers the next size that holds more words, and none after the largest', () => {
    expect(largerWordSearchSize(10)).toBe(12)
    expect(largerWordSearchSize(14)).toBe(16)
    expect(largerWordSearchSize(16)).toBeUndefined()
  })

  it('finds the smallest size a word of some length fits in', () => {
    expect(wordSearchSizeFor(12)).toBe(12)
    expect(wordSearchSizeFor(13)).toBe(14)
    expect(wordSearchSizeFor(17)).toBeUndefined()
  })
})

describe('fitToLimit', () => {
  it('adds up to the limit and reports what was left out', () => {
    expect(fitToLimit(10, 12, ['a', 'b', 'c', 'd'])).toEqual({
      added: ['a', 'b'],
      skipped: ['c', 'd'],
    })
  })

  it('adds everything when there is room', () => {
    expect(fitToLimit(2, 12, ['a', 'b'])).toEqual({ added: ['a', 'b'], skipped: [] })
  })

  it('adds nothing when the list is already full or over the limit', () => {
    expect(fitToLimit(12, 12, ['a'])).toEqual({ added: [], skipped: ['a'] })
    expect(fitToLimit(15, 12, ['a'])).toEqual({ added: [], skipped: ['a'] })
  })
})

describe('imageWeight', () => {
  it('adds up the embedded images wherever they are, and nothing else', () => {
    // 'AAAA' is 3 bytes, 'AAA=' is 2.
    const content = {
      pairs: [
        { first: { text: {}, image: 'data:image/jpeg;base64,AAAA' }, second: { text: {} } },
        { first: { text: { es: 'data:image/x' }, image: 'data:image/jpeg;base64,AAA=' } },
        { first: { image: 'https://example.org/a.jpg' }, second: { image: '' } },
      ],
    }
    expect(imageWeight(content)).toEqual({ count: 2, bytes: 5 })
  })

  it('is empty for an activity without images', () => {
    expect(imageWeight({ words: [{ id: 'a', text: { es: 'sol' } }] })).toEqual({
      count: 0,
      bytes: 0,
    })
  })
})

describe('LIMITS', () => {
  it('has the starting values of the redesign', () => {
    expect(LIMITS.memory.items.max).toBe(12)
    expect(LIMITS['multiple-choice'].options).toEqual({ min: 2, max: 6 })
    expect(LIMITS.grouping.groups.max).toBe(4)
  })
})

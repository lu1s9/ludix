import { describe, expect, it } from 'vitest'
import {
  incompleteIds,
  isCardFaceEmpty,
  isCrosswordEntryPlayable,
  isGroupingItemPlayable,
  isMatchingPairPlayable,
  isMemoryPairPlayable,
  isWordPlayable,
} from './incomplete'
import type { Activity, CrosswordLayout, WordSearchGrid } from './types'

const grid = (...words: string[]): WordSearchGrid => ({
  rows: [],
  placements: words.map((word) => ({ word, row: 0, col: 0, dRow: 0, dCol: 1 })),
})

const layout = (...entryIds: string[]): CrosswordLayout => ({
  width: 5,
  height: 5,
  placements: entryIds.map((entryId, index) => ({
    entryId,
    answer: 'SOL',
    row: index,
    col: 0,
    direction: 'across',
    number: index + 1,
  })),
})

describe('matching', () => {
  it('plays a pair with something to show on both sides', () => {
    expect(isMatchingPairPlayable({ prompt: { es: 'Perro' }, match: { es: 'Dog' } }, 'es')).toBe(
      true,
    )
    expect(
      isMatchingPairPlayable({ prompt: {}, image: 'data:image/x', match: { es: 'Dog' } }, 'es'),
    ).toBe(true)
  })

  it('skips a pair that lacks a side', () => {
    expect(isMatchingPairPlayable({ prompt: { es: 'Perro' }, match: {} }, 'es')).toBe(false)
    expect(isMatchingPairPlayable({ prompt: {}, match: { es: 'Dog' } }, 'es')).toBe(false)
    expect(isMatchingPairPlayable({ prompt: {}, image: 'data:image/x', match: {} }, 'es')).toBe(
      false,
    )
  })

  it('falls back to the other language, as the player does', () => {
    expect(isMatchingPairPlayable({ prompt: { es: 'Perro' }, match: { es: 'Dog' } }, 'en')).toBe(
      true,
    )
  })
})

describe('memory', () => {
  it('plays a pair whose first card has text or an image', () => {
    expect(
      isMemoryPairPlayable({ first: { text: { es: 'Sol' } }, second: { text: {} } }, 'es'),
    ).toBe(true)
    expect(
      isMemoryPairPlayable(
        { first: { text: {}, image: 'data:image/x' }, second: { text: {} } },
        'es',
      ),
    ).toBe(true)
  })

  it('skips a pair whose first card is empty, even if the second is written', () => {
    expect(
      isMemoryPairPlayable({ first: { text: {} }, second: { text: { es: 'Sun' } } }, 'es'),
    ).toBe(false)
    expect(isCardFaceEmpty({ text: {}, image: '' }, 'es')).toBe(true)
  })
})

describe('grouping', () => {
  it('plays an item with text or an image and skips an empty one', () => {
    expect(isGroupingItemPlayable({ text: { es: 'Pera' } }, 'es')).toBe(true)
    expect(isGroupingItemPlayable({ text: {}, image: 'data:image/x' }, 'es')).toBe(true)
    expect(isGroupingItemPlayable({ text: {} }, 'es')).toBe(false)
  })
})

describe('word search', () => {
  it('plays the words hidden in the grid, compared as they are written in it', () => {
    expect(isWordPlayable('Árbol', grid('ARBOL'))).toBe(true)
    expect(isWordPlayable('constelación', grid('ARBOL'))).toBe(false)
    expect(isWordPlayable('sol', undefined)).toBe(false)
  })
})

describe('crossword', () => {
  it('plays the entries placed in the layout', () => {
    expect(isCrosswordEntryPlayable({ id: 'a' }, layout('a'))).toBe(true)
    expect(isCrosswordEntryPlayable({ id: 'b' }, layout('a'))).toBe(false)
    expect(isCrosswordEntryPlayable({ id: 'a' }, undefined)).toBe(false)
  })
})

describe('incompleteIds', () => {
  const activity = <T extends Activity['type']>(type: T, content: Activity<T>['content']) =>
    ({ type, content }) as Activity

  it('lists the started items the player skips, in order, and not the blank ones', () => {
    expect(
      incompleteIds(
        activity('matching', {
          pairs: [
            { id: 'done', prompt: { es: 'Perro' }, match: { es: 'Dog' } },
            { id: 'half', prompt: { es: 'Gato' }, match: {} },
            { id: 'blank', prompt: {}, match: {} },
            { id: 'image-only', prompt: {}, image: 'data:image/x', match: {} },
          ],
        }),
        'es',
      ),
    ).toEqual(['half', 'image-only'])
  })

  it('memory: a pair with only its second card', () => {
    expect(
      incompleteIds(
        activity('memory', {
          pairs: [
            { id: 'one', first: { text: { es: 'Sol' } }, second: { text: {} } },
            { id: 'second-only', first: { text: {} }, second: { text: { es: 'Sun' } } },
            { id: 'blank', first: { text: {} }, second: { text: {} } },
          ],
        }),
        'es',
      ),
    ).toEqual(['second-only'])
  })

  it('word search: written words that are not in the grid of the language', () => {
    expect(
      incompleteIds(
        activity('word-search', {
          words: [
            { id: 'in', text: { es: 'sol' } },
            { id: 'out', text: { es: 'constelación' } },
            { id: 'blank', text: {} },
          ],
          size: 10,
          diagonals: false,
          backwards: false,
          grids: { es: grid('SOL') },
        }),
        'es',
      ),
    ).toEqual(['out'])
  })

  it('crossword: started entries that are not in the layout', () => {
    expect(
      incompleteIds(
        activity('crossword', {
          entries: [
            { id: 'placed', answer: { es: 'sol' }, clue: {} },
            { id: 'alone', answer: { es: 'xyz' }, clue: { es: 'Nada' } },
            { id: 'clue-only', answer: {}, clue: { es: 'Pista' } },
            { id: 'blank', answer: {}, clue: {} },
          ],
          layouts: { es: layout('placed') },
        }),
        'es',
      ),
    ).toEqual(['alone', 'clue-only'])
  })

  it('is empty for the types whose player skips nothing', () => {
    expect(
      incompleteIds(
        activity('multiple-choice', {
          questions: [{ id: 'q', prompt: {}, options: [] }],
          shuffle: false,
        }),
        'es',
      ),
    ).toEqual([])
    expect(
      incompleteIds(
        activity('true-false', {
          statements: [{ id: 's', text: {}, answer: true }],
          shuffle: false,
        }),
        'es',
      ),
    ).toEqual([])
    expect(
      incompleteIds(
        activity('grouping', {
          groups: [{ id: 'g', name: { es: 'Frutas' }, items: [{ id: 'i', text: {} }] }],
        }),
        'es',
      ),
    ).toEqual([])
  })
})

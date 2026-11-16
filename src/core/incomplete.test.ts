import { describe, expect, it } from 'vitest'
import {
  incompleteIds,
  isCardFaceEmpty,
  isCrosswordEntryPlayable,
  isGroupingItemPlayable,
  isMatchingPairPlayable,
  isMemoryPairPlayable,
  isQuestionPlayable,
  isStatementPlayable,
  isWordPlayable,
  playableShortfall,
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

  it('multiple choice: started questions with no prompt or fewer than two written options', () => {
    const option = (id: string, es?: string) => ({ id, text: es ? { es } : {}, correct: false })
    expect(
      incompleteIds(
        activity('multiple-choice', {
          questions: [
            { id: 'done', prompt: { es: '2 + 2' }, options: [option('a', '4'), option('b', '5')] },
            { id: 'no-prompt', prompt: {}, options: [option('c', '4'), option('d', '5')] },
            { id: 'one-option', prompt: { es: '3 + 3' }, options: [option('e', '6'), option('f')] },
            { id: 'blank', prompt: {}, options: [option('g'), option('h')] },
          ],
          shuffle: false,
        }),
        'es',
      ),
    ).toEqual(['no-prompt', 'one-option'])
  })

  it('true or false: none, because a started statement always has something to show', () => {
    expect(
      incompleteIds(
        activity('true-false', {
          statements: [
            { id: 'blank', text: {}, answer: true },
            { id: 'text', text: { en: 'Only in English' }, answer: true },
            { id: 'image', text: {}, image: 'data:image/x', answer: false },
          ],
          shuffle: false,
        }),
        'es',
      ),
    ).toEqual([])
  })
})

describe('multiple choice and true or false', () => {
  const options = [
    { id: 'a', text: { es: 'Sí' }, correct: true },
    { id: 'b', text: { es: 'No' }, correct: false },
  ]

  it('plays a question with a prompt or an image and two written options', () => {
    expect(isQuestionPlayable({ prompt: { es: '¿Llueve?' }, options }, 'es')).toBe(true)
    expect(isQuestionPlayable({ prompt: {}, image: 'data:image/x', options }, 'es')).toBe(true)
    expect(isQuestionPlayable({ prompt: { en: 'Rain?' }, options }, 'es')).toBe(true)
  })

  it('skips a question with nothing to ask or fewer than two written options', () => {
    expect(isQuestionPlayable({ prompt: {}, options }, 'es')).toBe(false)
    expect(isQuestionPlayable({ prompt: { es: '¿Llueve?' }, options: [options[0]] }, 'es')).toBe(
      false,
    )
    expect(
      isQuestionPlayable(
        {
          prompt: { es: '¿Llueve?' },
          options: [options[0], { id: 'c', text: {}, correct: false }],
        },
        'es',
      ),
    ).toBe(false)
  })

  it('plays a statement with text or an image and skips an empty one', () => {
    expect(isStatementPlayable({ text: { es: 'Llueve.' } }, 'es')).toBe(true)
    expect(isStatementPlayable({ text: {}, image: 'data:image/x' }, 'es')).toBe(true)
    expect(isStatementPlayable({ text: {} }, 'es')).toBe(false)
  })
})

describe('playableShortfall', () => {
  const activity = <T extends Activity['type']>(type: T, content: Activity<T>['content']) =>
    ({ type, content }) as Activity
  const pair = (id: string, complete = true) => ({
    id,
    prompt: { es: id },
    match: complete ? { es: `${id}!` } : {},
  })

  it('tells how many playable items a started activity lacks for its minimum', () => {
    expect(
      playableShortfall(
        activity('matching', { pairs: [pair('a'), pair('b'), pair('c', false)] }),
        'es',
      ),
    ).toEqual({ count: 2, min: 3, unit: 'pairs' })
  })

  it('says nothing once the minimum is reached', () => {
    expect(
      playableShortfall(activity('matching', { pairs: [pair('a'), pair('b'), pair('c')] }), 'es'),
    ).toBeUndefined()
  })

  it('says nothing for an activity nobody has started', () => {
    expect(
      playableShortfall(
        activity('matching', { pairs: [{ id: 'x', prompt: {}, match: {} }] }),
        'es',
      ),
    ).toBeUndefined()
  })

  it('counts the groups that have something to sort', () => {
    const group = (id: string, items: string[]) => ({
      id,
      name: { es: id },
      items: items.map((text) => ({ id: `${id}-${text}`, text: { es: text } })),
    })
    expect(
      playableShortfall(
        activity('grouping', { groups: [group('g1', ['uno']), group('g2', [])] }),
        'es',
      ),
    ).toEqual({ count: 1, min: 2, unit: 'groups' })
  })

  it('says nothing for the types with no minimum above one', () => {
    expect(
      playableShortfall(
        activity('true-false', {
          statements: [{ id: 's', text: { es: 'Llueve.' }, answer: true }],
          shuffle: false,
        }),
        'es',
      ),
    ).toBeUndefined()
  })
})

import { WORD_SEARCH_SIZES } from '@/core/limits'
import type { WordSearchContent } from '@/core/types'

export type Word = WordSearchContent['words'][number]

export const SIZES = WORD_SEARCH_SIZES

export function createWord(): Word {
  return { id: crypto.randomUUID(), text: {} }
}

export function createDefaultContent(): WordSearchContent {
  return {
    words: [createWord(), createWord(), createWord()],
    size: 10,
    diagonals: false,
    backwards: false,
    grids: {},
  }
}

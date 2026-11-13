import type { WordSearchContent } from '@/core/types'

export type Word = WordSearchContent['words'][number]

export const SIZES = [8, 10, 12, 14, 16]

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

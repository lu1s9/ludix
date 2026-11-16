// How much fits in each type of activity. Starting values, to be adjusted
// with real use. One source for the editors, the spreadsheet import and the
// bulk upload.
//
// Limits only stop adding more in the editor. They are not part of the stored
// format: an activity that is already over one still loads, saves and plays.

export interface Range {
  min: number
  max: number
}

export const LIMITS = {
  'multiple-choice': {
    items: { min: 1, max: 30 },
    options: { min: 2, max: 6 },
    text: { question: 200, option: 80 },
  },
  'true-false': { items: { min: 1, max: 40 }, text: { statement: 160 } },
  matching: { items: { min: 3, max: 8 }, text: { item: 40, pair: 40 } },
  memory: { items: { min: 2, max: 12 }, text: { card: 24 } },
  grouping: {
    groups: { min: 2, max: 4 },
    items: { min: 2, max: 24 },
    text: { group: 30, item: 30 },
  },
  'word-search': {
    /** Words that fit under a grid of each size. */
    wordsBySize: { 8: 8, 10: 10, 12: 12, 14: 15, 16: 18 } as Record<number, number>,
    minWordLength: 2,
  },
  crossword: { items: { min: 3, max: 15 }, text: { answer: 15, clue: 100 } },
} as const

/** Sides of the word search grid the editor offers, smallest first. */
export const WORD_SEARCH_SIZES = Object.keys(LIMITS['word-search'].wordsBySize)
  .map(Number)
  .sort((a, b) => a - b)

/** Largest total weight of the images of one activity (bytes). A proposal: measure before fixing it. */
export const MAX_IMAGES_BYTES = 4 * 1024 * 1024

/** Fraction from which the indicator says the limit is near. */
export const NEAR_LIMIT_RATIO = 0.8
/** Fraction from which a text field shows its character counter. */
export const SHOW_COUNTER_RATIO = 0.9

export type LimitState = 'ok' | 'near' | 'full'

export function limitState(count: number, max: number): LimitState {
  if (count >= max) return 'full'
  if (count >= Math.ceil(max * NEAR_LIMIT_RATIO)) return 'near'
  return 'ok'
}

/** Whether a text of `length` characters is close enough to `max` to show the counter. */
export function showsCounter(length: number, max: number): boolean {
  return length >= Math.ceil(max * SHOW_COUNTER_RATIO)
}

export function wordSearchMax(size: number): number {
  return LIMITS['word-search'].wordsBySize[size] ?? 10
}

/** The next grid size that holds more words than `size`, if there is one. */
export function largerWordSearchSize(size: number): number | undefined {
  return WORD_SEARCH_SIZES.find((other) => wordSearchMax(other) > wordSearchMax(size))
}

/** The smallest grid size a word of `length` letters fits in, if there is one. */
export function wordSearchSizeFor(length: number): number | undefined {
  return WORD_SEARCH_SIZES.find((size) => size >= length)
}

/** Cuts an incoming list (import, bulk upload) to the room that is left. */
export function fitToLimit<T>(current: number, max: number, incoming: T[]) {
  const room = Math.max(0, max - current)
  return { added: incoming.slice(0, room), skipped: incoming.slice(room) }
}

const DATA_IMAGE = /^data:image\/[^;,]*;base64,/

/**
 * How many images are embedded in a value (an activity content) and what they
 * weigh. Images kept as web addresses are not counted: their weight is not
 * known here and they do not travel inside the activity.
 */
export function imageWeight(value: unknown): { count: number; bytes: number } {
  const total = { count: 0, bytes: 0 }
  const walk = (node: unknown, property?: string) => {
    if (typeof node === 'string') {
      const prefix = property === 'image' ? DATA_IMAGE.exec(node)?.[0] : undefined
      if (!prefix) return
      const padding = node.endsWith('==') ? 2 : node.endsWith('=') ? 1 : 0
      total.count++
      total.bytes += Math.max(0, ((node.length - prefix.length) * 3) / 4 - padding)
    } else if (Array.isArray(node)) {
      node.forEach((item) => walk(item))
    } else if (node && typeof node === 'object') {
      Object.entries(node).forEach(([key, item]) => walk(item, key))
    }
  }
  walk(value)
  return total
}

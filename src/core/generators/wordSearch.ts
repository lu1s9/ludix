import { shuffled } from '../shuffle'
import type { WordSearchGrid, WordSearchPlacement } from '../types'
import { normalizeWord } from './words'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const EMPTY = ''

export interface WordSearchOptions {
  /** Requested side of the square grid. It grows if a word is longer. */
  size: number
  diagonals: boolean
  /** Also write words right to left and bottom to top. */
  backwards: boolean
  /** Source of randomness in [0, 1). Pass a seeded one for repeatable output. */
  random?: () => number
}

export interface WordSearchResult extends WordSearchGrid {
  /** Normalized words that did not fit in the grid. */
  skipped: string[]
}

type Step = Pick<WordSearchPlacement, 'dRow' | 'dCol'>

function directions(options: WordSearchOptions): Step[] {
  const forward: Step[] = [
    { dRow: 0, dCol: 1 },
    { dRow: 1, dCol: 0 },
  ]
  if (options.diagonals) forward.push({ dRow: 1, dCol: 1 }, { dRow: -1, dCol: 1 })
  return options.backwards
    ? [...forward, ...forward.map(({ dRow, dCol }) => ({ dRow: -dRow || 0, dCol: -dCol || 0 }))]
    : forward
}

/**
 * Hides the words in a square grid of letters. Words are normalized
 * (see `normalizeWord`), deduplicated and may share letters where they cross.
 */
export function generateWordSearch(words: string[], options: WordSearchOptions): WordSearchResult {
  const random = options.random ?? Math.random
  const unique = [...new Set(words.map(normalizeWord))].filter((word) => word.length >= 2)
  const longest = Math.max(0, ...unique.map((word) => word.length))
  const size = Math.max(1, Math.floor(options.size), longest)

  const cells: string[][] = Array.from({ length: size }, () => Array<string>(size).fill(EMPTY))
  const placements: WordSearchPlacement[] = []
  const skipped: string[] = []
  const steps = directions(options)

  const fits = (word: string, { row, col, dRow, dCol }: WordSearchPlacement) =>
    [...word].every((letter, index) => {
      const cell = cells[row + dRow * index]?.[col + dCol * index]
      return cell === EMPTY || cell === letter
    })

  // Longest first: they have the fewest places to go.
  for (const word of [...unique].sort((a, b) => b.length - a.length)) {
    const candidates: WordSearchPlacement[] = []
    for (const step of steps) {
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          candidates.push({ word, row, col, ...step })
        }
      }
    }
    const spot = shuffled(candidates, random).find((candidate) => fits(word, candidate))
    if (!spot) {
      skipped.push(word)
      continue
    }
    ;[...word].forEach((letter, index) => {
      cells[spot.row + spot.dRow * index][spot.col + spot.dCol * index] = letter
    })
    placements.push(spot)
  }

  const rows = cells.map((row) =>
    row.map((cell) => cell || ALPHABET[Math.floor(random() * ALPHABET.length)]).join(''),
  )
  return { rows, placements, skipped }
}

import type { CrosswordDirection, CrosswordLayout, CrosswordPlacement } from '../types'
import { normalizeWord } from './words'

export interface CrosswordInput {
  id: string
  answer: string
}

export interface CrosswordResult extends CrosswordLayout {
  /** Ids of the entries that could not be crossed with the rest. */
  skipped: string[]
}

interface Cell {
  letter: string
  /** Directions of the words that already run through this cell. */
  across: boolean
  down: boolean
}

interface Slot {
  row: number
  col: number
  direction: CrosswordDirection
}

const key = (row: number, col: number) => `${row},${col}`
const step = (direction: CrosswordDirection) =>
  direction === 'across' ? { dRow: 0, dCol: 1 } : { dRow: 1, dCol: 0 }

/**
 * Arranges the answers into a crossword. The first (longest) answer is laid
 * across; every other one must cross a word already on the grid. Two words
 * never touch side by side, so every run of letters is one of the answers.
 */
export function generateCrossword(entries: CrosswordInput[]): CrosswordResult {
  const grid = new Map<string, Cell>()
  const placed: (Slot & { entryId: string; answer: string })[] = []

  /** Number of crossings if the word can go in the slot, otherwise -1. */
  const crossings = (word: string, { row, col, direction }: Slot): number => {
    const { dRow, dCol } = step(direction)
    // The cells just before and just after must be free, or the word would
    // run into another one.
    if (grid.has(key(row - dRow, col - dCol))) return -1
    if (grid.has(key(row + dRow * word.length, col + dCol * word.length))) return -1

    let count = 0
    for (let index = 0; index < word.length; index++) {
      const r = row + dRow * index
      const c = col + dCol * index
      const cell = grid.get(key(r, c))
      if (cell) {
        if (cell.letter !== word[index] || cell[direction]) return -1
        count++
      } else if (grid.has(key(r + dCol, c + dRow)) || grid.has(key(r - dCol, c - dRow))) {
        // A new letter next to an existing word would form an unintended word.
        return -1
      }
    }
    return count
  }

  const put = (entryId: string, answer: string, slot: Slot) => {
    const { dRow, dCol } = step(slot.direction)
    ;[...answer].forEach((letter, index) => {
      const cellKey = key(slot.row + dRow * index, slot.col + dCol * index)
      const cell = grid.get(cellKey) ?? { letter, across: false, down: false }
      cell[slot.direction] = true
      grid.set(cellKey, cell)
    })
    placed.push({ entryId, answer, ...slot })
  }

  /** The slot that crosses the most existing words, if there is any. */
  const bestSlot = (word: string): Slot | undefined => {
    let best: { slot: Slot; count: number } | undefined
    for (const [cellKey, cell] of grid) {
      // A cell already crossed in both directions cannot take another word.
      if (cell.across === cell.down) continue
      const direction: CrosswordDirection = cell.across ? 'down' : 'across'
      const { dRow, dCol } = step(direction)
      const [row, col] = cellKey.split(',').map(Number)
      for (let index = 0; index < word.length; index++) {
        if (word[index] !== cell.letter) continue
        const slot = { row: row - dRow * index, col: col - dCol * index, direction }
        const count = crossings(word, slot)
        if (count > (best?.count ?? 0)) best = { slot, count }
      }
    }
    return best?.slot
  }

  const usable = entries
    .map((entry) => ({ id: entry.id, answer: normalizeWord(entry.answer) }))
    .filter((entry) => entry.answer.length >= 2)
    .sort((a, b) => b.answer.length - a.answer.length)

  let waiting = usable
  if (waiting.length > 0) {
    put(waiting[0].id, waiting[0].answer, { row: 0, col: 0, direction: 'across' })
    waiting = waiting.slice(1)
  }
  // A word with no crossing now may get one once others are placed, so keep
  // going over the waiting list until a full pass places nothing.
  for (let progress = true; progress && waiting.length > 0;) {
    progress = false
    const stillWaiting: typeof waiting = []
    for (const entry of waiting) {
      const slot = bestSlot(entry.answer)
      if (slot) {
        put(entry.id, entry.answer, slot)
        progress = true
      } else {
        stillWaiting.push(entry)
      }
    }
    waiting = stillWaiting
  }

  const placedIds = new Set(placed.map((item) => item.entryId))
  const skipped = entries.filter((entry) => !placedIds.has(entry.id)).map((entry) => entry.id)
  if (placed.length === 0) return { width: 0, height: 0, placements: [], skipped }

  // Shift everything so the grid starts at row 0, column 0.
  const minRow = Math.min(...placed.map((item) => item.row))
  const minCol = Math.min(...placed.map((item) => item.col))
  const shifted = placed
    .map((item) => ({ ...item, row: item.row - minRow, col: item.col - minCol }))
    .sort((a, b) => a.row - b.row || a.col - b.col)

  // Clues are numbered in reading order; an across and a down word that
  // start in the same cell share their number.
  const numbers = new Map<string, number>()
  const placements: CrosswordPlacement[] = shifted.map((item) => {
    const cellKey = key(item.row, item.col)
    if (!numbers.has(cellKey)) numbers.set(cellKey, numbers.size + 1)
    return { ...item, number: numbers.get(cellKey)! }
  })

  const span = (item: (typeof shifted)[number], direction: CrosswordDirection) =>
    item.direction === direction ? item.answer.length : 1

  return {
    width: Math.max(...shifted.map((item) => item.col + span(item, 'across'))),
    height: Math.max(...shifted.map((item) => item.row + span(item, 'down'))),
    placements,
    skipped,
  }
}

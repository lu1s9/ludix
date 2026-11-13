import { describe, expect, it } from 'vitest'
import type { WordSearchGrid, WordSearchPlacement } from '../types'
import { generateWordSearch } from './wordSearch'
import { normalizeWord } from './words'

/** Small seeded generator so every run of the tests sees the same grids. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function read(grid: WordSearchGrid, { word, row, col, dRow, dCol }: WordSearchPlacement): string {
  return [...word].map((_, index) => grid.rows[row + dRow * index]?.[col + dCol * index]).join('')
}

const WORDS = ['perro', 'gato', 'caballo', 'ratón', 'ñandú', 'oso']
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

describe('normalizeWord', () => {
  it('uppercases and removes accents, spaces and punctuation, keeping Ñ', () => {
    expect(normalizeWord('ratón')).toBe('RATON')
    expect(normalizeWord('Ñandú')).toBe('ÑANDU')
    expect(normalizeWord(' osa mayor! ')).toBe('OSAMAYOR')
    expect(normalizeWord('niño')).toBe('NIÑO')
  })
})

describe('generateWordSearch', () => {
  it.each(SEEDS)('contains every word where its placement says (seed %i)', (seed) => {
    const grid = generateWordSearch(WORDS, {
      size: 10,
      diagonals: true,
      backwards: true,
      random: seeded(seed),
    })
    expect(grid.skipped).toEqual([])
    expect(grid.placements.map((placement) => placement.word).sort()).toEqual(
      WORDS.map(normalizeWord).sort(),
    )
    for (const placement of grid.placements) {
      expect(read(grid, placement)).toBe(placement.word)
    }
  })

  it('builds a full square grid of the requested size', () => {
    const grid = generateWordSearch(WORDS, {
      size: 12,
      diagonals: false,
      backwards: false,
      random: seeded(1),
    })
    expect(grid.rows).toHaveLength(12)
    for (const row of grid.rows) expect(row).toMatch(/^[A-ZÑ]{12}$/)
  })

  it('grows the grid to fit a word longer than the requested size', () => {
    const grid = generateWordSearch(['murcielago'], {
      size: 4,
      diagonals: false,
      backwards: false,
      random: seeded(1),
    })
    expect(grid.rows).toHaveLength(10)
    expect(read(grid, grid.placements[0])).toBe('MURCIELAGO')
  })

  it.each(SEEDS)('only writes left to right and top to bottom by default (seed %i)', (seed) => {
    const grid = generateWordSearch(WORDS, {
      size: 10,
      diagonals: false,
      backwards: false,
      random: seeded(seed),
    })
    for (const { dRow, dCol } of grid.placements) {
      expect([dRow, dCol]).toSatisfy(
        ([r, c]: number[]) => (r === 0 && c === 1) || (r === 1 && c === 0),
      )
    }
  })

  it.each(SEEDS)('never writes diagonals backwards unless asked (seed %i)', (seed) => {
    const grid = generateWordSearch(WORDS, {
      size: 10,
      diagonals: true,
      backwards: false,
      random: seeded(seed),
    })
    for (const { dCol } of grid.placements) expect(dCol).toBeGreaterThanOrEqual(0)
  })

  it('reports the words that do not fit instead of dropping them silently', () => {
    const grid = generateWordSearch(['ab', 'cd', 'ef', 'gh'], {
      size: 2,
      diagonals: false,
      backwards: false,
      random: seeded(1),
    })
    expect(grid.placements.length + grid.skipped.length).toBe(4)
    expect(grid.skipped.length).toBeGreaterThan(0)
    for (const placement of grid.placements) expect(read(grid, placement)).toBe(placement.word)
  })

  it('ignores duplicates, blanks and single letters', () => {
    const grid = generateWordSearch(['Sol', 'SOL', ' sol ', '', 'a'], {
      size: 5,
      diagonals: false,
      backwards: false,
      random: seeded(1),
    })
    expect(grid.placements.map((placement) => placement.word)).toEqual(['SOL'])
  })

  it('gives the same grid for the same seed', () => {
    const options = { size: 10, diagonals: true, backwards: true }
    expect(generateWordSearch(WORDS, { ...options, random: seeded(42) })).toEqual(
      generateWordSearch(WORDS, { ...options, random: seeded(42) }),
    )
  })
})

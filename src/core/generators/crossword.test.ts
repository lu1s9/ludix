import { describe, expect, it } from 'vitest'
import type { CrosswordLayout } from '../types'
import { generateCrossword, type CrosswordInput } from './crossword'

const entries = (...answers: string[]): CrosswordInput[] =>
  answers.map((answer, index) => ({ id: `e${index + 1}`, answer }))

/** Draws the layout as rows of letters, failing if two words disagree on a cell. */
function draw(layout: CrosswordLayout): string[] {
  const cells = Array.from({ length: layout.height }, () => Array<string>(layout.width).fill('.'))
  for (const { answer, row, col, direction } of layout.placements) {
    ;[...answer].forEach((letter, index) => {
      const r = direction === 'down' ? row + index : row
      const c = direction === 'across' ? col + index : col
      expect(r).toBeLessThan(layout.height)
      expect(c).toBeLessThan(layout.width)
      expect(['.', letter]).toContain(cells[r][c])
      cells[r][c] = letter
    })
  }
  return cells.map((row) => row.join(''))
}

/** Every run of two or more letters, read across and down. */
function runs(rows: string[]): string[] {
  const columns = Array.from({ length: rows[0]?.length ?? 0 }, (_, col) =>
    rows.map((row) => row[col]).join(''),
  )
  return [...rows, ...columns].flatMap((line) => line.split('.').filter((run) => run.length > 1))
}

const WORD_SETS = [
  ['elefante', 'tigre', 'gato', 'perro', 'raton', 'oso', 'leon'],
  ['manzana', 'naranja', 'pera', 'uva', 'melon', 'sandia', 'platano', 'fresa'],
  ['sol', 'luna', 'estrella', 'planeta', 'cometa', 'galaxia'],
  ['aaa', 'aaaa', 'aa', 'aaaaa'],
]

describe('generateCrossword', () => {
  it.each(WORD_SETS)(
    'has no invalid crossings: every run of letters is an answer (%s…)',
    (...words) => {
      const layout = generateCrossword(entries(...words))
      const answers = layout.placements.map((placement) => placement.answer).sort()
      expect(runs(draw(layout)).sort()).toEqual(answers)
    },
  )

  it.each(WORD_SETS)('accounts for every entry as placed or skipped (%s…)', (...words) => {
    const input = entries(...words)
    const layout = generateCrossword(input)
    const seen = [...layout.placements.map((placement) => placement.entryId), ...layout.skipped]
    expect(seen.sort()).toEqual(input.map((entry) => entry.id).sort())
  })

  it('places all the words of an easy set and connects them', () => {
    const layout = generateCrossword(entries('elefante', 'tigre', 'gato', 'perro'))
    expect(layout.skipped).toEqual([])
    expect(layout.placements).toHaveLength(4)
    // Connected: each word after the first shares a cell with another word.
    const rows = draw(layout)
    const letters = rows.join('').replace(/\./g, '').length
    const total = layout.placements.reduce((sum, placement) => sum + placement.answer.length, 0)
    expect(total - letters).toBeGreaterThanOrEqual(3)
  })

  it('lays a single word across, starting at the corner', () => {
    expect(generateCrossword(entries('sol'))).toEqual({
      width: 3,
      height: 1,
      placements: [
        { entryId: 'e1', answer: 'SOL', row: 0, col: 0, direction: 'across', number: 1 },
      ],
      skipped: [],
    })
  })

  it('skips words that share no letter with the rest', () => {
    const layout = generateCrossword(entries('abc', 'xyz'))
    expect(layout.placements.map((placement) => placement.entryId)).toEqual(['e1'])
    expect(layout.skipped).toEqual(['e2'])
  })

  it('skips answers that are empty or a single letter', () => {
    const layout = generateCrossword(entries('sol', '', 'a', '  '))
    expect(layout.skipped).toEqual(['e2', 'e3', 'e4'])
  })

  it('returns an empty layout when there is nothing to place', () => {
    expect(generateCrossword([])).toEqual({ width: 0, height: 0, placements: [], skipped: [] })
  })

  it('normalizes answers: uppercase, no accents or spaces', () => {
    const layout = generateCrossword(entries('Vía Láctea'))
    expect(layout.placements[0].answer).toBe('VIALACTEA')
  })

  it('numbers clues in reading order, sharing a number when two words start together', () => {
    const layout = generateCrossword(entries('elefante', 'tigre', 'gato', 'perro', 'leon'))
    const starts = layout.placements.map(({ row, col, number }) => ({ row, col, number }))
    const sorted = [...starts].sort((a, b) => a.row - b.row || a.col - b.col)
    expect(sorted.map((start) => start.number)).toEqual(
      [...sorted.map((start) => start.number)].sort((a, b) => a - b),
    )
    for (const a of starts) {
      for (const b of starts) {
        expect(a.number === b.number).toBe(a.row === b.row && a.col === b.col)
      }
    }
    expect(Math.min(...starts.map((start) => start.number))).toBe(1)
  })

  it('keeps the grid tight: its size matches the cells actually used', () => {
    const layout = generateCrossword(entries('elefante', 'tigre', 'gato'))
    const rows = draw(layout)
    expect(rows[0]).toMatch(/[A-Z]/)
    expect(rows.at(-1)).toMatch(/[A-Z]/)
    expect(rows.some((row) => row[0] !== '.')).toBe(true)
    expect(rows.some((row) => row.at(-1) !== '.')).toBe(true)
  })
})

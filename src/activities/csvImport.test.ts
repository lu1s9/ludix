import { describe, expect, it } from 'vitest'
import { createDefaultContent as crosswordDefaults } from './crossword/defaults'
import { importRows } from './csvImport'
import { createDefaultContent as groupingDefaults } from './grouping/defaults'
import { createDefaultContent as matchingDefaults } from './matching/defaults'
import { createDefaultContent as memoryDefaults } from './memory/defaults'
import { createDefaultContent as multipleChoiceDefaults } from './multiple-choice/defaults'
import { createDefaultContent as trueFalseDefaults } from './true-false/defaults'
import { createDefaultContent as wordSearchDefaults } from './word-search/defaults'
import { validateActivity } from '@/core/validate'
import { createActivity } from '@/core/activity'

describe('importRows: multiple choice', () => {
  it('reads question, correct answer and wrong answers', () => {
    const content = multipleChoiceDefaults()
    const result = importRows(
      'multiple-choice',
      content,
      [['Capital de Francia', 'París', 'Roma', 'Lima']],
      'es',
    )
    expect(result).toEqual({ added: 1, skipped: 0 })
    expect(content.questions).toHaveLength(1)
    expect(content.questions[0].prompt).toEqual({ es: 'Capital de Francia' })
    expect(content.questions[0].options.map((option) => [option.text.es, option.correct])).toEqual([
      ['París', true],
      ['Roma', false],
      ['Lima', false],
    ])
  })

  it('adds an empty second option when a row has only the correct answer', () => {
    const content = multipleChoiceDefaults()
    importRows('multiple-choice', content, [['2 + 2', '4']], 'es')
    expect(content.questions[0].options).toHaveLength(2)
    expect(content.questions[0].options[1].text).toEqual({})
  })

  it('skips rows without a question or without an answer', () => {
    const content = multipleChoiceDefaults()
    const result = importRows(
      'multiple-choice',
      content,
      [['Solo pregunta'], ['', 'Respuesta'], ['P', 'R', 'X']],
      'es',
    )
    expect(result).toEqual({ added: 1, skipped: 2 })
  })

  it('keeps the questions already written and adds after them', () => {
    const content = multipleChoiceDefaults()
    content.questions[0].prompt = { es: 'Ya escrita' }
    importRows('multiple-choice', content, [['Nueva', 'Sí', 'No']], 'es')
    expect(content.questions.map((question) => question.prompt.es)).toEqual(['Ya escrita', 'Nueva'])
  })

  it('leaves the content untouched when no row is usable', () => {
    const content = multipleChoiceDefaults()
    const before = structuredClone(content)
    expect(importRows('multiple-choice', content, [['Solo pregunta']], 'es')).toEqual({
      added: 0,
      skipped: 1,
    })
    expect(content).toEqual(before)
  })
})

describe('importRows: true or false', () => {
  it('understands several ways of writing true and false', () => {
    const content = trueFalseDefaults()
    const rows = [
      ['El sol es una estrella', 'V'],
      ['Los peces vuelan', 'falso'],
      ['Water is wet', 'TRUE'],
      ['Ice is hot', 'no'],
      ['Sí con acento', 'Sí'],
    ]
    expect(importRows('true-false', content, rows, 'es')).toEqual({ added: 5, skipped: 0 })
    expect(content.statements.map((statement) => statement.answer)).toEqual([
      true,
      false,
      true,
      false,
      true,
    ])
  })

  it('skips rows whose answer it cannot understand, instead of guessing', () => {
    const content = trueFalseDefaults()
    const result = importRows(
      'true-false',
      content,
      [['Sin respuesta'], ['Rara', 'quizás'], ['Buena', 'F']],
      'es',
    )
    expect(result).toEqual({ added: 1, skipped: 2 })
    expect(content.statements.map((statement) => statement.text.es)).toEqual(['Buena'])
  })
})

describe('importRows: pairs', () => {
  it('reads matching pairs and requires both sides', () => {
    const content = matchingDefaults()
    const result = importRows(
      'matching',
      content,
      [['Perro', 'Dog'], ['Gato'], ['Casa', 'House']],
      'es',
    )
    expect(result).toEqual({ added: 2, skipped: 1 })
    expect(content.pairs.map((pair) => [pair.prompt.es, pair.match.es])).toEqual([
      ['Perro', 'Dog'],
      ['Casa', 'House'],
    ])
  })

  it('reads memory pairs, where the second card is optional', () => {
    const content = memoryDefaults()
    expect(importRows('memory', content, [['Sol', 'Sun'], ['Luna']], 'es')).toEqual({
      added: 2,
      skipped: 0,
    })
    expect(content.pairs.map((pair) => [pair.first.text.es, pair.second.text.es])).toEqual([
      ['Sol', 'Sun'],
      ['Luna', undefined],
    ])
  })
})

describe('importRows: grouping', () => {
  it('gathers items under their group, ignoring case', () => {
    const content = groupingDefaults()
    const rows = [['Frutas', 'Pera'], ['Animales', 'Perro'], ['frutas', 'Uva'], ['Sin elemento']]
    expect(importRows('grouping', content, rows, 'es')).toEqual({ added: 3, skipped: 1 })
    expect(
      content.groups.map((group) => [group.name.es, group.items.map((item) => item.text.es)]),
    ).toEqual([
      ['Frutas', ['Pera', 'Uva']],
      ['Animales', ['Perro']],
    ])
  })

  it('adds to a group that already exists', () => {
    const content = groupingDefaults()
    content.groups[0].name = { es: 'Frutas' }
    content.groups[0].items[0].text = { es: 'Manzana' }
    importRows('grouping', content, [['Frutas', 'Pera']], 'es')
    expect(content.groups).toHaveLength(1)
    expect(content.groups[0].items.map((item) => item.text.es)).toEqual(['Manzana', 'Pera'])
  })
})

describe('importRows: puzzles', () => {
  it('reads one word per row for a word search', () => {
    const content = wordSearchDefaults()
    expect(importRows('word-search', content, [['sol'], ['luna'], ['']], 'es')).toEqual({
      added: 2,
      skipped: 1,
    })
    expect(content.words.map((word) => word.text.es)).toEqual(['sol', 'luna'])
  })

  it('reads answer and clue for a crossword', () => {
    const content = crosswordDefaults()
    importRows('crossword', content, [['luna', 'Satélite de la Tierra'], ['sol']], 'es')
    expect(content.entries.map((entry) => [entry.answer.es, entry.clue.es])).toEqual([
      ['luna', 'Satélite de la Tierra'],
      ['sol', undefined],
    ])
  })
})

describe('importRows: every type', () => {
  const cases = [
    ['multiple-choice', multipleChoiceDefaults, [['P', 'R', 'X']]],
    ['true-false', trueFalseDefaults, [['A', 'V']]],
    ['matching', matchingDefaults, [['A', 'B']]],
    ['memory', memoryDefaults, [['A', 'B']]],
    ['grouping', groupingDefaults, [['G', 'I']]],
    ['word-search', wordSearchDefaults, [['sol']]],
    ['crossword', crosswordDefaults, [['sol', 'pista']]],
  ] as const

  it.each(cases)('%s: imported content is a valid activity', (type, defaults, rows) => {
    const content = defaults()
    importRows(type, content as never, rows as unknown as string[][], 'en')
    expect(validateActivity(createActivity(type, content as never, 'en')).ok).toBe(true)
  })

  it.each(cases)('%s: writes the text in the requested language only', (type, defaults, rows) => {
    const content = defaults()
    importRows(type, content as never, rows as unknown as string[][], 'en')
    expect(JSON.stringify(content)).toContain('"en":')
    expect(JSON.stringify(content)).not.toContain('"es":')
  })
})

describe('importRows: limits', () => {
  const rows = (count: number, from = 1) =>
    Array.from({ length: count }, (_, index) => [`P${from + index}`, `M${from + index}`])

  it('adds up to the limit and names the rows left out', () => {
    const content = memoryDefaults()
    importRows('memory', content, rows(10), 'es')
    const result = importRows('memory', content, rows(4, 11), 'es')
    expect(result).toEqual({ added: 2, skipped: 0, leftOut: ['P13', 'P14'] })
    expect(content.pairs).toHaveLength(12)
    expect(content.pairs.at(-1)?.first.text.es).toBe('P12')
  })

  it('adds nothing to a list already over the limit, and removes nothing from it', () => {
    const content = matchingDefaults()
    content.pairs = rows(10).map(([prompt, match], index) => ({
      id: String(index),
      prompt: { es: prompt },
      match: { es: match },
    }))
    const before = structuredClone(content)
    expect(importRows('matching', content, rows(2, 11), 'es')).toEqual({
      added: 0,
      skipped: 0,
      leftOut: ['P11', 'P12'],
    })
    expect(content).toEqual(before)
  })

  it('word search: the limit is the one of the grid size', () => {
    const content = wordSearchDefaults()
    content.size = 8
    const result = importRows(
      'word-search',
      content,
      Array.from({ length: 10 }, (_, index) => [`palabra${index + 1}`]),
      'es',
    )
    expect(result).toEqual({ added: 8, skipped: 0, leftOut: ['palabra9', 'palabra10'] })
    expect(content.words).toHaveLength(8)
  })

  it('grouping: stops at the maximum of groups and of items', () => {
    const content = groupingDefaults()
    const result = importRows(
      'grouping',
      content,
      [
        ['A', 'a1'],
        ['B', 'b1'],
        ['C', 'c1'],
        ['D', 'd1'],
        ['E', 'e1'],
        ['A', 'a2'],
      ],
      'es',
    )
    expect(result).toEqual({ added: 5, skipped: 0, leftOut: ['e1'] })
    expect(content.groups.map((group) => group.name.es)).toEqual(['A', 'B', 'C', 'D'])

    const many = Array.from({ length: 25 }, (_, index) => ['A', `x${index + 1}`])
    const full = importRows('grouping', content, many, 'es')
    expect(full.added).toBe(19)
    expect(full.leftOut).toEqual(['x20', 'x21', 'x22', 'x23', 'x24', 'x25'])
  })
})

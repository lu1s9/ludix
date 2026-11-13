import { describe, expect, it } from 'vitest'
import { validateActivity } from './validate'

function multipleChoice(overrides: Record<string, unknown> = {}) {
  return {
    id: '3f2b1c9e-8a4d-4e6f-9b1a-2c3d4e5f6a7b',
    schemaVersion: 1,
    type: 'multiple-choice',
    title: 'Capitals',
    locales: ['es', 'en'],
    theme: 'default',
    content: {
      shuffle: false,
      questions: [
        {
          id: 'q1',
          prompt: { es: 'Capital de Francia', en: 'Capital of France' },
          options: [
            { id: 'o1', text: { es: 'París', en: 'Paris' }, correct: true },
            { id: 'o2', text: { es: 'Roma', en: 'Rome' }, correct: false },
          ],
        },
      ],
    },
    createdAt: '2026-11-13T12:00:00.000Z',
    updatedAt: '2026-11-13T12:00:00.000Z',
    ...overrides,
  }
}

function issuesOf(input: unknown): string[] {
  const result = validateActivity(input)
  return result.ok ? [] : result.issues
}

describe('validateActivity', () => {
  it('accepts a valid multiple-choice activity and returns it', () => {
    const input = multipleChoice()
    const result = validateActivity(input)
    expect(result).toEqual({ ok: true, activity: input })
  })

  it('rejects values that are not objects', () => {
    expect(validateActivity(null).ok).toBe(false)
    expect(validateActivity('activity').ok).toBe(false)
  })

  it('rejects an unknown activity type', () => {
    expect(issuesOf(multipleChoice({ type: 'quiz' }))[0]).toMatch(/^type: /)
  })

  it('rejects an unsupported schema version', () => {
    expect(issuesOf(multipleChoice({ schemaVersion: 2 }))[0]).toMatch(/^schemaVersion: /)
  })

  it('rejects an activity with no locales', () => {
    expect(issuesOf(multipleChoice({ locales: [] }))[0]).toMatch(/^locales: /)
  })

  it('rejects a question with no correct option', () => {
    const input = multipleChoice()
    input.content.questions[0].options[0].correct = false
    expect(issuesOf(input)).toEqual([
      'content.questions.0.options: A question needs at least one correct option',
    ])
  })

  it('rejects a question with fewer than two options', () => {
    const input = multipleChoice()
    input.content.questions[0].options.pop()
    expect(issuesOf(input)).toEqual([
      'content.questions.0.options: A question needs at least two options',
    ])
  })

  it('rejects text in a language the app does not support', () => {
    const input = multipleChoice()
    input.content.questions[0].prompt = { fr: 'Capitale de la France' } as never
    expect(issuesOf(input)[0]).toMatch(/^content\.questions\.0\.prompt/)
  })

  it('accepts object content for types not yet defined', () => {
    expect(validateActivity(multipleChoice({ type: 'crossword', content: {} })).ok).toBe(true)
  })
})

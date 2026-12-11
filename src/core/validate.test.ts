import { describe, expect, it } from 'vitest'
import { validateActivity } from './validate'

function multipleChoice(overrides: Record<string, unknown> = {}) {
  return {
    id: '3f2b1c9e-8a4d-4e6f-9b1a-2c3d4e5f6a7b',
    schemaVersion: 2,
    type: 'multiple-choice',
    title: { es: 'Capitales', en: 'Capitals' },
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
    expect(issuesOf(multipleChoice({ schemaVersion: 3 }))[0]).toMatch(/^schemaVersion: /)
  })

  it('rejects an activity with no locales', () => {
    expect(issuesOf(multipleChoice({ locales: [] }))[0]).toMatch(/^locales: /)
  })

  it('accepts a question with no correct option yet, so unfinished work stays readable', () => {
    const input = multipleChoice()
    input.content.questions[0].options[0].correct = false
    expect(validateActivity(input).ok).toBe(true)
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
})

describe('validateActivity: limits on shared content', () => {
  const withImage = (image: string) => {
    const input = multipleChoice()
    Object.assign(input.content.questions[0], { image })
    return input
  }

  it.each([
    'data:image/jpeg;base64,AAAA',
    'data:image/png;base64,AAAA',
    'data:image/webp;base64,AAAA',
    'data:image/gif;base64,AAAA',
    'https://example.org/a.jpg',
    '',
  ])('accepts %j as an image', (image) => {
    expect(validateActivity(withImage(image)).ok).toBe(true)
  })

  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>1</script>',
    'data:image/svg+xml,<svg onload=alert(1)>',
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'file:///etc/passwd',
  ])('rejects %j as an image', (image) => {
    expect(issuesOf(withImage(image))[0]).toMatch(/^content\.questions\.0\.image/)
  })

  it('rejects a crossword too large to draw', () => {
    const content = {
      entries: [],
      layouts: { es: { width: 100000, height: 100000, placements: [] } },
    }
    expect(validateActivity(multipleChoice({ type: 'crossword', content })).ok).toBe(false)
  })

  it('rejects a word search too large to draw', () => {
    const content = {
      words: [],
      size: 5000,
      diagonals: false,
      backwards: false,
      grids: { es: { rows: Array.from({ length: 5000 }, () => 'A'), placements: [] } },
    }
    expect(validateActivity(multipleChoice({ type: 'word-search', content })).ok).toBe(false)
  })
})

// One well-formed sample per type, and one way each can be malformed.
const samples: Record<string, { valid: unknown; invalid: unknown }> = {
  'true-false': {
    valid: {
      shuffle: true,
      statements: [{ id: 's1', text: { es: 'El sol es una estrella' }, answer: true }],
    },
    invalid: { shuffle: true, statements: [{ id: 's1', text: {}, answer: 'yes' }] },
  },
  matching: {
    valid: {
      pairs: [
        {
          id: 'p1',
          prompt: { es: 'Perro' },
          image: 'data:image/png;base64,AAAA',
          match: { es: 'Dog' },
        },
      ],
    },
    invalid: { pairs: [{ id: 'p1', prompt: { es: 'Perro' } }] },
  },
  memory: {
    valid: {
      pairs: [
        {
          id: 'p1',
          first: { text: { es: 'Gato' } },
          second: { text: {}, image: 'data:image/png;base64,AAAA' },
        },
      ],
    },
    invalid: { pairs: [{ id: 'p1', first: { text: { es: 'Gato' } } }] },
  },
  grouping: {
    valid: {
      groups: [{ id: 'g1', name: { es: 'Frutas' }, items: [{ id: 'i1', text: { es: 'Pera' } }] }],
    },
    invalid: { groups: [{ id: 'g1', name: { es: 'Frutas' }, items: 'Pera' }] },
  },
  'word-search': {
    valid: {
      words: [{ id: 'w1', text: { es: 'sol' } }],
      size: 3,
      diagonals: false,
      backwards: false,
      grids: {
        es: {
          rows: ['SOL', 'ABC', 'DEF'],
          placements: [{ word: 'SOL', row: 0, col: 0, dRow: 0, dCol: 1 }],
        },
      },
    },
    invalid: {
      words: [],
      size: 3,
      diagonals: false,
      backwards: false,
      grids: {
        es: { rows: ['SOL'], placements: [{ word: 'SOL', row: 0, col: 0, dRow: 0, dCol: 2 }] },
      },
    },
  },
  crossword: {
    valid: {
      entries: [{ id: 'e1', answer: { es: 'sol' }, clue: { es: 'Estrella cercana' } }],
      layouts: {
        es: {
          width: 3,
          height: 1,
          placements: [
            { entryId: 'e1', answer: 'SOL', row: 0, col: 0, direction: 'across', number: 1 },
          ],
        },
      },
    },
    invalid: {
      entries: [],
      layouts: {
        es: {
          width: 3,
          height: 1,
          placements: [
            { entryId: 'e1', answer: 'SOL', row: 0, col: 0, direction: 'sideways', number: 1 },
          ],
        },
      },
    },
  },
}

describe.each(Object.entries(samples))('validateActivity: %s', (type, { valid, invalid }) => {
  it('accepts well-formed content', () => {
    expect(issuesOf(multipleChoice({ type, content: valid }))).toEqual([])
  })

  it('rejects malformed content', () => {
    expect(issuesOf(multipleChoice({ type, content: invalid }))[0]).toMatch(/^content\./)
  })

  it('rejects content that is not an object', () => {
    expect(validateActivity(multipleChoice({ type, content: 'nope' })).ok).toBe(false)
  })
})

describe('validateActivity: image descriptions', () => {
  const IMAGE = 'data:image/png;base64,AAAA'
  const text = { es: 'Texto', en: 'Text' }

  /** One activity content per type that takes images, with `extra` next to every image. */
  const described = (extra: Record<string, unknown>) => ({
    'multiple-choice': {
      shuffle: false,
      questions: [
        {
          id: 'q1',
          prompt: text,
          image: IMAGE,
          ...extra,
          options: [
            { id: 'o1', text, correct: true },
            { id: 'o2', text, correct: false },
          ],
        },
      ],
    },
    'true-false': {
      shuffle: false,
      statements: [{ id: 's1', text, image: IMAGE, ...extra, answer: true }],
    },
    matching: { pairs: [{ id: 'p1', prompt: text, image: IMAGE, ...extra, match: text }] },
    memory: {
      pairs: [
        {
          id: 'm1',
          first: { text, image: IMAGE, ...extra },
          second: { text, image: IMAGE, ...extra },
        },
      ],
    },
    grouping: {
      groups: [{ id: 'g1', name: text, items: [{ id: 'i1', text, image: IMAGE, ...extra }] }],
    },
  })
  const types = Object.keys(described({})) as (keyof ReturnType<typeof described>)[]

  it.each(types)('%s keeps the description of an image', (type) => {
    const input = multipleChoice({
      type,
      content: described({ imageAlt: { es: 'Un perro café', en: 'A brown dog' } })[type],
    })
    const result = validateActivity(input)
    expect(result).toStrictEqual({ ok: true, activity: input })
    expect(JSON.stringify(result)).toContain('"imageAlt":{"es":"Un perro café","en":"A brown dog"}')
  })

  it.each(types)('%s keeps a description written in one language only', (type) => {
    const input = multipleChoice({ type, content: described({ imageAlt: { en: 'A dog' } })[type] })
    expect(validateActivity(input)).toStrictEqual({ ok: true, activity: input })
  })

  it.each(types)('%s loads unchanged when it was saved before descriptions existed', (type) => {
    const input = multipleChoice({ type, content: described({})[type] })
    const result = validateActivity(input)
    expect(result).toStrictEqual({ ok: true, activity: input })
    expect(JSON.stringify(result)).not.toContain('imageAlt')
  })

  it.each(types)('%s keeps a description whose image is gone', (type) => {
    const input = multipleChoice({
      type,
      content: described({ image: undefined, imageAlt: { es: 'Un perro' } })[type],
    })
    expect(issuesOf(input)).toEqual([])
  })

  it.each(types)('%s rejects a description that is not a text per language', (type) => {
    for (const imageAlt of ['Un perro', 7, ['Un perro'], null, { es: 7 }, { fr: 'Un chien' }]) {
      const input = multipleChoice({ type, content: described({ imageAlt })[type] })
      expect(issuesOf(input)[0]).toMatch(/^content\..*imageAlt/)
    }
  })

  it('rejects a description the same way as any other text', () => {
    const wrong = (extra: Record<string, unknown>) =>
      issuesOf(
        multipleChoice({
          type: 'true-false',
          content: {
            shuffle: false,
            statements: [{ id: 's1', text, answer: true, ...extra }],
          },
        }),
      ).map((issue) => issue.replace(/^[^:]*: /, ''))
    expect(wrong({ imageAlt: 'x' })).toEqual(wrong({ text: 'x' }))
    expect(wrong({ imageAlt: { fr: 'x' } })).toEqual(wrong({ text: { fr: 'x' } }))
  })
})

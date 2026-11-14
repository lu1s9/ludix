import { describe, expect, it } from 'vitest'
import { migrateActivity } from './migrate'
import { validateActivity } from './validate'

/** An activity exactly as version 1 of the app saved it. */
function version1(overrides: Record<string, unknown> = {}) {
  return {
    id: '3f2b1c9e-8a4d-4e6f-9b1a-2c3d4e5f6a7b',
    schemaVersion: 1,
    type: 'true-false',
    title: 'Ciencia',
    instructions: 'Decide si es verdad',
    locales: ['es'],
    theme: 'default',
    content: {
      shuffle: false,
      statements: [{ id: 's1', text: { es: 'El sol es una estrella' }, answer: true }],
    },
    createdAt: '2026-11-13T12:00:00.000Z',
    updatedAt: '2026-11-13T12:00:00.000Z',
    ...overrides,
  }
}

describe('migrateActivity: version 1 to 2', () => {
  it('moves the title and instructions under the activity language', () => {
    expect(migrateActivity(version1())).toEqual({
      ...version1(),
      schemaVersion: 2,
      title: { es: 'Ciencia' },
      instructions: { es: 'Decide si es verdad' },
    })
  })

  it('uses the first language of the activity', () => {
    const migrated = migrateActivity(version1({ locales: ['en', 'es'], title: 'Science' }))
    expect(migrated).toMatchObject({ title: { en: 'Science' } })
  })

  it('turns an empty title into no text at all', () => {
    expect(migrateActivity(version1({ title: '', instructions: '' }))).toMatchObject({
      title: {},
      instructions: {},
    })
  })

  it('does not add instructions to an activity that had none', () => {
    const withoutInstructions: Record<string, unknown> = version1()
    delete withoutInstructions.instructions
    expect(migrateActivity(withoutInstructions)).not.toHaveProperty('instructions')
  })

  it('keeps everything else exactly as it was', () => {
    const original = version1()
    const migrated = migrateActivity(original) as typeof original
    expect(migrated.content).toEqual(original.content)
    expect(migrated.id).toBe(original.id)
    expect(migrated.theme).toBe(original.theme)
    expect(migrated.createdAt).toBe(original.createdAt)
    expect(migrated.updatedAt).toBe(original.updatedAt)
  })

  it('does not modify the object it was given', () => {
    const original = version1()
    migrateActivity(original)
    expect(original).toEqual(version1())
  })

  it('produces an activity the current app accepts', () => {
    const result = validateActivity(version1())
    expect(result.ok).toBe(true)
    expect(result.ok && result.activity.title).toEqual({ es: 'Ciencia' })
  })
})

describe('migrateActivity: everything else', () => {
  it('leaves an activity already in the current format untouched', () => {
    const current = { ...version1(), schemaVersion: 2, title: { es: 'Ciencia' }, instructions: {} }
    expect(migrateActivity(current)).toBe(current)
  })

  it('migrating twice gives the same result as migrating once', () => {
    const once = migrateActivity(version1())
    expect(migrateActivity(once)).toEqual(once)
  })

  it.each([null, undefined, 'text', 42, [], {}, { schemaVersion: 'one' }, { schemaVersion: 99 }])(
    'returns %j as it is',
    (value) => {
      expect(migrateActivity(value)).toEqual(value)
    },
  )

  it('still rejects a version 1 activity that was malformed', () => {
    expect(validateActivity(version1({ title: 42 })).ok).toBe(false)
    expect(validateActivity(version1({ locales: [] })).ok).toBe(false)
  })

  it('rejects a version newer than this app understands', () => {
    expect(validateActivity({ ...version1(), schemaVersion: 3, title: {} }).ok).toBe(false)
  })
})

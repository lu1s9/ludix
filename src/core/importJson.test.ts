import { describe, expect, it } from 'vitest'
import { createActivity } from './activity'
import { importActivityJson } from './importJson'
import type { Activity } from './types'
import { validateActivity } from './validate'

function sample(): Activity<'true-false'> {
  return {
    ...createActivity(
      'true-false',
      {
        shuffle: false,
        statements: [{ id: 's1', text: { es: 'El sol es una estrella' }, answer: true }],
      },
      'es',
    ),
    title: { es: 'Ciencia' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const NOW = new Date('2026-11-14T10:00:00.000Z')

describe('importActivityJson', () => {
  it('reads an exported activity, keeping its content', () => {
    const original = sample()
    const result = importActivityJson(JSON.stringify(original), NOW)
    expect(result.ok && result.activity.title).toEqual({ es: 'Ciencia' })
    expect(result.ok && result.activity.content).toEqual(original.content)
    expect(result.ok && validateActivity(result.activity).ok).toBe(true)
  })

  it('gives the copy a new id and fresh dates, so nothing is overwritten', () => {
    const original = sample()
    const result = importActivityJson(JSON.stringify(original), NOW)
    expect(result.ok && result.activity.id).not.toBe(original.id)
    expect(result.ok && result.activity.createdAt).toBe('2026-11-14T10:00:00.000Z')
    expect(result.ok && result.activity.updatedAt).toBe('2026-11-14T10:00:00.000Z')
  })

  it('reads a file saved by an older version of the app', () => {
    const old = { ...sample(), schemaVersion: 1, title: 'Ciencia', instructions: 'Lee con calma' }
    const result = importActivityJson(JSON.stringify(old), NOW)
    expect(result.ok && result.activity.schemaVersion).toBe(2)
    expect(result.ok && result.activity.instructions).toEqual({ es: 'Lee con calma' })
  })

  it('keeps embedded images and removes links to images elsewhere', () => {
    const original = sample()
    Object.assign(original.content.statements[0], { image: 'data:image/jpeg;base64,AAAA' })
    original.content.statements.push({
      id: 's2',
      text: { es: 'Otra' },
      answer: false,
      image: 'https://tracker.example/pixel.jpg',
    })
    const result = importActivityJson(JSON.stringify(original), NOW)
    expect(result.ok && result.activity.content).toMatchObject({
      statements: [{ image: 'data:image/jpeg;base64,AAAA' }, { image: '' }],
    })
  })

  it('keeps the description of an image, also when the image itself is removed', () => {
    const original = sample()
    Object.assign(original.content.statements[0], {
      image: 'data:image/jpeg;base64,AAAA',
      imageAlt: { es: 'El sol al amanecer', en: 'The sun at dawn' },
    })
    original.content.statements.push({
      id: 's2',
      text: { es: 'Otra' },
      answer: false,
      image: 'https://tracker.example/pixel.jpg',
      imageAlt: { es: 'https://tracker.example/pixel.jpg' },
    })
    const result = importActivityJson(JSON.stringify(original), NOW)
    expect(result.ok && result.activity.content).toStrictEqual({
      shuffle: false,
      statements: [
        {
          id: 's1',
          text: { es: 'El sol es una estrella' },
          answer: true,
          image: 'data:image/jpeg;base64,AAAA',
          imageAlt: { es: 'El sol al amanecer', en: 'The sun at dawn' },
        },
        {
          id: 's2',
          text: { es: 'Otra' },
          answer: false,
          image: '',
          imageAlt: { es: 'https://tracker.example/pixel.jpg' },
        },
      ],
    })
  })

  it('reads a file exported before descriptions existed without adding anything', () => {
    const original = sample()
    Object.assign(original.content.statements[0], { image: 'data:image/jpeg;base64,AAAA' })
    const result = importActivityJson(JSON.stringify(original), NOW)
    expect(result.ok && result.activity.content).toStrictEqual(original.content)
    expect(JSON.stringify(result)).not.toContain('imageAlt')
  })

  it('rejects a file whose image description is not a text per language', () => {
    const original = sample()
    Object.assign(original.content.statements[0], { imageAlt: 'El sol' })
    expect(importActivityJson(JSON.stringify(original), NOW)).toEqual({ ok: false })
  })

  it.each(['', 'not json', '[]', '{}', 'null', '{"type":"true-false"}'])('rejects %j', (text) => {
    expect(importActivityJson(text, NOW)).toEqual({ ok: false })
  })

  it('drops fields the app does not know', () => {
    const result = importActivityJson(
      JSON.stringify({ ...sample(), owner: 'someone', __proto__: { admin: true } }),
      NOW,
    )
    expect(result.ok && Object.keys(result.activity).sort()).toEqual(
      [
        'content',
        'createdAt',
        'id',
        'locales',
        'schemaVersion',
        'theme',
        'title',
        'type',
        'updatedAt',
      ].sort(),
    )
  })
})

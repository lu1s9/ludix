import { describe, expect, it } from 'vitest'
import { createActivity, preferredLocale, resolveText } from './activity'
import { validateActivity } from './validate'

describe('createActivity', () => {
  it('builds an activity that passes validation', () => {
    const activity = createActivity('multiple-choice', { questions: [], shuffle: false }, 'en')
    expect(validateActivity(activity)).toEqual({ ok: true, activity })
    expect(activity.locales).toEqual(['en'])
  })

  it('gives each activity its own id', () => {
    const content = { questions: [], shuffle: false }
    const first = createActivity('multiple-choice', content, 'es')
    const second = createActivity('multiple-choice', content, 'es')
    expect(first.id).not.toBe(second.id)
  })
})

describe('resolveText', () => {
  it('returns the text in the requested language', () => {
    expect(resolveText({ es: 'Hola', en: 'Hello' }, 'en')).toBe('Hello')
  })

  it('falls back to another language when the requested one is missing or empty', () => {
    expect(resolveText({ es: 'Hola' }, 'en')).toBe('Hola')
    expect(resolveText({ es: 'Hola', en: '' }, 'en')).toBe('Hola')
  })

  it('returns an empty string when there is no text', () => {
    expect(resolveText({}, 'es')).toBe('')
  })
})

describe('preferredLocale', () => {
  it('uses the wanted language when the activity has it', () => {
    expect(preferredLocale({ locales: ['es', 'en'] }, 'en')).toBe('en')
    expect(preferredLocale({ locales: ['es', 'en'] }, 'en-US')).toBe('en')
    expect(preferredLocale({ locales: ['es', 'en'] }, 'ES')).toBe('es')
  })

  it('falls back to the first language of the activity', () => {
    expect(preferredLocale({ locales: ['en'] }, 'es')).toBe('en')
    expect(preferredLocale({ locales: ['es', 'en'] }, 'fr-FR')).toBe('es')
    expect(preferredLocale({ locales: ['es'] }, '')).toBe('es')
  })
})

import { describe, expect, it } from 'vitest'
import { LOCALES } from '@/core/types'
import { playerStrings } from '@/player/strings'

// These tests guide whoever adds or edits a translation: they name the
// exact texts that are missing or left over.

const files = import.meta.glob<Record<string, unknown>>('./*.json', {
  eager: true,
  import: 'default',
})
const load = (locale: string) => files[`./${locale}.json`] ?? {}

/** Every text in a messages file, as dotted paths: "home.title", "editor.saved"… */
function paths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix]
  return Object.entries(value).flatMap(([key, child]) =>
    paths(child, prefix ? `${prefix}.${key}` : key),
  )
}

const reference = paths(load('es')).sort()

describe('translations', () => {
  it('has one messages file per language, and no others', () => {
    const found = Object.keys(files).map((file) => file.slice(2).replace('.json', ''))
    expect(found.sort()).toEqual([...LOCALES].sort())
  })

  it.each(LOCALES)('%s.json has exactly the same texts as es.json', (locale) => {
    const own = paths(load(locale)).sort()
    expect({
      missing: reference.filter((path) => !own.includes(path)),
      unknown: own.filter((path) => !reference.includes(path)),
    }).toEqual({ missing: [], unknown: [] })
  })

  it.each(LOCALES)('%s.json has no empty texts', (locale) => {
    const messages = load(locale)
    const read = (path: string) =>
      path
        .split('.')
        .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], messages)
    expect(paths(messages).filter((path) => read(path) === '')).toEqual([])
  })

  it.each(LOCALES)('the player texts exist in %s', (locale) => {
    expect(Object.keys(playerStrings[locale]).sort()).toEqual(Object.keys(playerStrings.es).sort())
  })
})

import { describe, expect, it } from 'vitest'
import { buildAiPrompt, defaultAiCount, maxAiCount } from './aiPrompt'
import { ACTIVITY_TYPES, LOCALES } from './types'

describe('buildAiPrompt', () => {
  it.each(ACTIVITY_TYPES)('builds a clear prompt for %s in every locale', (type) => {
    for (const locale of LOCALES) {
      const prompt = buildAiPrompt({
        type,
        topic: 'Sistema Solar',
        grade: '5.º primaria',
        count: defaultAiCount(type),
        locale,
      })
      expect(prompt).toContain('Sistema Solar')
      expect(prompt).toContain('5.º primaria')
      expect(prompt).toContain(String(defaultAiCount(type)))
    }
  })

  it('clamps requested count between 1 and the type maximum', () => {
    const low = buildAiPrompt({ type: 'crossword', topic: 'Agua', count: 0, locale: 'es' })
    expect(low).toContain('Crea 1 ')
    const high = buildAiPrompt({ type: 'crossword', topic: 'Agua', count: 999, locale: 'es' })
    expect(high).toContain(`Crea ${maxAiCount('crossword')} `)
  })
})

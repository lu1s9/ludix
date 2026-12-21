import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import type { CuratedActivityMeta } from './catalog'
import { createDownloadsStorage, formatBytes } from './downloads'
import type { Activity } from './types'

const sampleMeta: CuratedActivityMeta = {
  slug: 'sistema-solar-test',
  type: 'true-false',
  title: { es: 'Sistema solar', en: 'Solar system' },
  summary: { es: 'Prueba offline', en: 'Offline test' },
  subject: 'sciences',
  grade: 'primary',
  locales: ['es', 'en'],
  theme: 'default',
  updatedAt: '2026-12-20T00:00:00.000Z',
}

const sampleActivity = (id = '11111111-1111-4111-8111-111111111111'): Activity => ({
  id,
  schemaVersion: 2,
  type: 'true-false',
  title: { es: 'Sistema solar', en: 'Solar system' },
  locales: ['es', 'en'],
  theme: 'default',
  content: {
    statements: [{ id: 's1', text: { es: 'El Sol es una estrella.' }, answer: true }],
    shuffle: false,
  },
  createdAt: '2026-12-20T00:00:00.000Z',
  updatedAt: '2026-12-20T00:00:00.000Z',
})

describe('downloadsStorage', () => {
  it('saves, lists, retrieves, removes, and clears downloaded activities', async () => {
    const store = createDownloadsStorage(`ludix-downloads-test-${crypto.randomUUID()}`)
    expect(await store.list()).toEqual([])
    expect(await store.has(sampleMeta.slug)).toBe(false)

    const saved = await store.save(
      sampleMeta,
      sampleActivity(),
      new Date('2026-12-20T10:00:00.000Z'),
    )
    expect(saved.slug).toBe(sampleMeta.slug)
    expect(saved.bytes).toBeGreaterThan(100)
    expect(await store.has(sampleMeta.slug)).toBe(true)

    const secondMeta: CuratedActivityMeta = { ...sampleMeta, slug: 'capitales-test' }
    await store.save(
      secondMeta,
      sampleActivity('22222222-2222-4222-8222-222222222222'),
      new Date('2026-12-20T12:00:00.000Z'),
    )

    const listed = await store.list()
    expect(listed.map((item) => item.slug)).toEqual(['capitales-test', 'sistema-solar-test'])

    await store.remove(sampleMeta.slug)
    expect(await store.has(sampleMeta.slug)).toBe(false)
    expect((await store.list()).map((item) => item.slug)).toEqual(['capitales-test'])

    await store.clear()
    expect(await store.list()).toEqual([])
  })

  it('rejects invalid activity payloads when saving', async () => {
    const store = createDownloadsStorage(`ludix-downloads-invalid-${crypto.randomUUID()}`)
    await expect(store.save(sampleMeta, { bad: true } as unknown as Activity)).rejects.toThrow()
  })
})

describe('formatBytes', () => {
  it('formats bytes, kilobytes, and megabytes cleanly', () => {
    expect(formatBytes(512, 'es')).toBe('512 B')
    expect(formatBytes(2048, 'en')).toBe('2 KB')
    expect(formatBytes(1_572_864, 'en')).toBe('1.5 MB')
  })
})

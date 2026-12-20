import { describe, expect, it } from 'vitest'
import sitemap from '../../public/sitemap.xml?raw'
import { CURATED_CATALOG, cloneCuratedActivity, curatedByType, findCuratedBySlug } from './catalog'
import { SITE_URL } from './seo'
import { ACTIVITY_TYPES } from './types'
import { validateActivity } from './validate'

const catalogFiles = import.meta.glob<string>('../../public/catalog/*.json', {
  eager: true,
  query: '?raw',
  import: 'default',
})

describe('curated catalog', () => {
  it('provides at least two curated activities for every activity type with unique slugs', () => {
    const slugs = new Set(CURATED_CATALOG.map((item) => item.slug))
    expect(slugs.size).toBe(CURATED_CATALOG.length)
    for (const type of ACTIVITY_TYPES) {
      expect(curatedByType(type).length).toBeGreaterThanOrEqual(2)
    }
  })

  it('has a valid JSON activity file for every entry and matches its metadata', () => {
    for (const meta of CURATED_CATALOG) {
      expect(findCuratedBySlug(meta.slug)).toBe(meta)
      const raw = catalogFiles[`../../public/catalog/${meta.slug}.json`]
      expect(raw, `Missing public/catalog/${meta.slug}.json`).toBeTruthy()
      const parsed = validateActivity(JSON.parse(raw))
      expect(parsed.ok, `${meta.slug} failed validation`).toBe(true)
      if (parsed.ok) {
        expect(parsed.activity.type).toBe(meta.type)
        expect(parsed.activity.locales).toEqual(meta.locales)
      }
    }
  })

  it('clones curated activities with a fresh id and timestamps without mutating the source', () => {
    const raw = catalogFiles[`../../public/catalog/${CURATED_CATALOG[0].slug}.json`]
    const parsed = validateActivity(JSON.parse(raw))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const now = new Date('2026-12-21T15:00:00.000Z')
    const cloned = cloneCuratedActivity(parsed.activity, now)
    expect(cloned.id).not.toBe(parsed.activity.id)
    expect(cloned.createdAt).toBe('2026-12-21T15:00:00.000Z')
    expect(cloned.updatedAt).toBe('2026-12-21T15:00:00.000Z')
    expect(cloned.content).toEqual(parsed.activity.content)
  })

  it('lists /explorar and every curated activity in public/sitemap.xml', () => {
    expect(sitemap).toContain(`<loc>${SITE_URL}/explorar</loc>`)
    for (const meta of CURATED_CATALOG) {
      expect(sitemap).toContain(`<loc>${SITE_URL}/explorar/${meta.slug}</loc>`)
    }
  })
})

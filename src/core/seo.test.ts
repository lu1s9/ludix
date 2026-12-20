import { describe, expect, it } from 'vitest'
import sitemap from '../../public/sitemap.xml?raw'
import { ACTIVITY_LANDINGS, SITE_URL, findActivityLandingBySlug } from './seo'
import { ACTIVITY_TYPES, LOCALES } from './types'

describe('SEO activity landings', () => {
  it('covers every supported activity type with a unique slug', () => {
    const types = ACTIVITY_LANDINGS.map((entry) => entry.type).sort()
    const slugs = new Set(ACTIVITY_LANDINGS.map((entry) => entry.slug))
    expect(types).toEqual([...ACTIVITY_TYPES].sort())
    expect(slugs.size).toBe(ACTIVITY_LANDINGS.length)
  })

  it('has complete copy and FAQs in every supported locale', () => {
    for (const entry of ACTIVITY_LANDINGS) {
      expect(findActivityLandingBySlug(entry.slug)).toBe(entry)
      for (const locale of LOCALES) {
        const copy = entry.copy[locale]
        expect(copy.title.length).toBeGreaterThan(15)
        expect(copy.description.length).toBeGreaterThan(50)
        expect(copy.h1.length).toBeGreaterThan(10)
        expect(copy.highlights).toHaveLength(3)
        expect(copy.faq.length).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('matches all URLs declared in public/sitemap.xml', () => {
    expect(sitemap).toContain(`<loc>${SITE_URL}/</loc>`)
    expect(sitemap).toContain(`<loc>${SITE_URL}/privacy</loc>`)
    expect(sitemap).toContain(`<loc>${SITE_URL}/terms</loc>`)
    for (const entry of ACTIVITY_LANDINGS) {
      expect(sitemap).toContain(`<loc>${SITE_URL}/crear/${entry.slug}</loc>`)
    }
  })
})

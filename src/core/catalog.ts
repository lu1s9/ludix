import rawCatalog from './curatedCatalog.json'
import { isDataImage, keepImages } from './imageRefs'
import type { Activity, ActivityType, Locale, LocalizedText, ThemeId } from './types'
import { validateActivity } from './validate'

export const CATALOG_SUBJECTS = [
  'sciences',
  'geography',
  'history',
  'language',
  'math',
  'languages',
  'technology',
] as const

export type CatalogSubject = (typeof CATALOG_SUBJECTS)[number]
export type CatalogGrade = 'primary' | 'secondary' | 'general'

export interface CuratedActivityMeta {
  slug: string
  type: ActivityType
  title: LocalizedText
  summary: LocalizedText
  subject: CatalogSubject
  grade: CatalogGrade
  locales: Locale[]
  theme: ThemeId
  updatedAt: string
}

export const CURATED_CATALOG = rawCatalog as unknown as readonly CuratedActivityMeta[]

export function findCuratedBySlug(slug: string): CuratedActivityMeta | undefined {
  return CURATED_CATALOG.find((item) => item.slug === slug)
}

export function curatedByType(type: ActivityType): CuratedActivityMeta[] {
  return CURATED_CATALOG.filter((item) => item.type === type)
}

/** Downloads and validates a curated activity JSON from `/catalog/<slug>.json`. */
export async function loadCuratedActivity(
  slug: string,
  baseUrl = import.meta.env.BASE_URL,
): Promise<Activity | undefined> {
  const response = await fetch(`${baseUrl}catalog/${encodeURIComponent(slug)}.json`)
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
    return undefined
  }
  const data: unknown = await response.json()
  const result = validateActivity(data)
  if (!result.ok) return undefined
  return keepImages(result.activity, isDataImage)
}

/** Creates an editable copy with a fresh id and timestamps, ready to save in activeStorage. */
export function cloneCuratedActivity(activity: Activity, now = new Date()): Activity {
  const timestamp = now.toISOString()
  return {
    ...(JSON.parse(JSON.stringify(activity)) as Activity),
    id: crypto.randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

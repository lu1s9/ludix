import { isDataImage, keepImages } from './imageRefs'
import type { Activity } from './types'
import { validateActivity } from './validate'

export type ImportedActivity = { ok: true; activity: Activity } | { ok: false }

/**
 * Reads an activity from the text of a JSON file exported by this app (any
 * format version). The copy gets a new id, so importing never overwrites an
 * existing activity, and keeps only embedded images: a file from someone
 * else must not be able to load pictures from their server.
 */
export function importActivityJson(text: string, now = new Date()): ImportedActivity {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false }
  }
  const result = validateActivity(data)
  if (!result.ok) return { ok: false }

  const timestamp = now.toISOString()
  return {
    ok: true,
    activity: {
      ...keepImages(result.activity, isDataImage),
      id: crypto.randomUUID(),
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  }
}

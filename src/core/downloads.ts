import { clear, createStore, del, get, set, values, type UseStore } from 'idb-keyval'
import type { CatalogGrade, CatalogSubject, CuratedActivityMeta } from './catalog'
import type { Activity, Locale, LocalizedText } from './types'
import { validateActivity } from './validate'

export interface DownloadedActivity {
  slug: string
  subject: CatalogSubject
  grade: CatalogGrade
  summary: LocalizedText
  activity: Activity
  downloadedAt: string
  bytes: number
}

export interface DownloadsStorage {
  list(): Promise<DownloadedActivity[]>
  get(slug: string): Promise<DownloadedActivity | undefined>
  has(slug: string): Promise<boolean>
  save(meta: CuratedActivityMeta, activity: Activity, now?: Date): Promise<DownloadedActivity>
  remove(slug: string): Promise<void>
  clear(): Promise<void>
}

function estimateBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength
}

function parseRecord(raw: unknown): DownloadedActivity | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const candidate = raw as Record<string, unknown>
  if (typeof candidate.slug !== 'string' || !candidate.slug) return undefined
  if (typeof candidate.downloadedAt !== 'string') return undefined
  if (typeof candidate.subject !== 'string' || typeof candidate.grade !== 'string') return undefined
  const validated = validateActivity(candidate.activity)
  if (!validated.ok) return undefined
  const bytes =
    typeof candidate.bytes === 'number' && Number.isFinite(candidate.bytes) && candidate.bytes > 0
      ? candidate.bytes
      : estimateBytes(validated.activity)
  const summary =
    candidate.summary && typeof candidate.summary === 'object'
      ? (candidate.summary as LocalizedText)
      : {}
  return {
    slug: candidate.slug,
    subject: candidate.subject as CatalogSubject,
    grade: candidate.grade as CatalogGrade,
    summary,
    activity: validated.activity,
    downloadedAt: candidate.downloadedAt,
    bytes,
  }
}

/**
 * Dedicated offline storage for curated activities saved for offline play
 * (both in web browsers and inside the Android Capacitor WebView).
 * Never requires an account and stays separate from editable "My activities".
 */
export function createDownloadsStorage(databaseName = 'ludix-downloads'): DownloadsStorage {
  let store: UseStore | undefined
  const useStore = () => (store ??= createStore(databaseName, 'items'))

  return {
    async list() {
      const records = await values<unknown>(useStore())
      return records
        .map(parseRecord)
        .filter((item): item is DownloadedActivity => item !== undefined)
        .sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt))
    },
    async get(slug) {
      return parseRecord(await get<unknown>(slug, useStore()))
    },
    async has(slug) {
      return (await this.get(slug)) !== undefined
    },
    async save(meta, activity, now = new Date()) {
      const validated = validateActivity(activity)
      if (!validated.ok) throw new Error('Invalid activity payload')
      const base: Omit<DownloadedActivity, 'bytes'> = {
        slug: meta.slug,
        subject: meta.subject,
        grade: meta.grade,
        summary: meta.summary,
        activity: validated.activity,
        downloadedAt: now.toISOString(),
      }
      const record: DownloadedActivity = {
        ...base,
        bytes: estimateBytes(base),
      }
      await set(meta.slug, record, useStore())
      return record
    },
    async remove(slug) {
      await del(slug, useStore())
    },
    async clear() {
      await clear(useStore())
    },
  }
}

export const downloadsStorage: DownloadsStorage = createDownloadsStorage()

/** Formats a byte count into a short human-readable label (KB / MB). */
export function formatBytes(bytes: number, locale: Locale): string {
  if (bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`
  const kb = bytes / 1024
  if (kb < 1024) {
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(kb)} KB`
  }
  const mb = kb / 1024
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(mb)} MB`
}

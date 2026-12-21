import { computed, ref } from 'vue'
import { loadCuratedActivity, type CuratedActivityMeta } from '@/core/catalog'
import { downloadsStorage, type DownloadedActivity } from '@/core/downloads'
import type { Activity } from '@/core/types'

const items = ref<DownloadedActivity[]>([])
const loaded = ref(false)
const savingSlugs = ref<Set<string>>(new Set())

async function refreshDownloads(): Promise<DownloadedActivity[]> {
  const list = await downloadsStorage.list()
  items.value = list
  loaded.value = true
  return list
}

// Kick off an initial silent load when imported in the browser.
let initialPromise: Promise<DownloadedActivity[]> | undefined
export function ensureDownloadsLoaded(): Promise<DownloadedActivity[]> {
  initialPromise ??= refreshDownloads().catch(() => [])
  return initialPromise
}

export function useDownloads() {
  void ensureDownloadsLoaded()

  const slugSet = computed(() => new Set(items.value.map((item) => item.slug)))
  const totalBytes = computed(() => items.value.reduce((sum, item) => sum + item.bytes, 0))
  const count = computed(() => items.value.length)

  function isDownloaded(slug: string): boolean {
    return slugSet.value.has(slug)
  }

  function isSaving(slug: string): boolean {
    return savingSlugs.value.has(slug)
  }

  async function saveForOffline(
    meta: CuratedActivityMeta,
    preloaded?: Activity,
  ): Promise<DownloadedActivity> {
    const nextSaving = new Set(savingSlugs.value)
    nextSaving.add(meta.slug)
    savingSlugs.value = nextSaving
    try {
      const activity = preloaded ?? (await loadCuratedActivity(meta.slug))
      if (!activity) throw new Error('Curated activity not found')
      const saved = await downloadsStorage.save(meta, activity)
      await refreshDownloads()
      return saved
    } finally {
      const cleaned = new Set(savingSlugs.value)
      cleaned.delete(meta.slug)
      savingSlugs.value = cleaned
    }
  }

  async function removeDownload(slug: string): Promise<void> {
    await downloadsStorage.remove(slug)
    await refreshDownloads()
  }

  async function clearDownloads(): Promise<void> {
    await downloadsStorage.clear()
    await refreshDownloads()
  }

  return {
    items,
    loaded,
    count,
    totalBytes,
    isDownloaded,
    isSaving,
    refreshDownloads,
    saveForOffline,
    removeDownload,
    clearDownloads,
  }
}

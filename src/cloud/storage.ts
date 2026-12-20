import type { SupabaseClient } from '@supabase/supabase-js'
import { collectImages, isDataImage, keepImages, mapImages } from '@/core/imageRefs'
import { isValidJpegBlob } from '@/core/images'
import type { ActivityStorage } from '@/core/storage'
import type { Activity } from '@/core/types'
import { validateActivity } from '@/core/validate'

const TABLE = 'activities'
const BUCKET = 'activity-images'

/** Account storage: everything the device storage does, plus sharing by link. */
export interface CloudStorage extends ActivityStorage {
  isShared(id: string): Promise<boolean>
  setShared(id: string, shared: boolean): Promise<void>
  /** Deletes every image stored under the signed-in user's folder in Storage. */
  deleteAllImages(): Promise<void>
}

/**
 * An activity read from the cloud. Its images may only be embedded ones or
 * files in this project's own storage: a shared activity is written by a
 * stranger, and an image on any other server would let them track who opens it.
 */
function readable(client: SupabaseClient, data: unknown): Activity | undefined {
  const result = validateActivity(data)
  if (!result.ok) return undefined
  const ours = client.storage.from(BUCKET).getPublicUrl('').data.publicUrl
  return keepImages(result.activity, (image) => isDataImage(image) || image.startsWith(ours))
}

async function sha256(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function createCloudStorage(client: SupabaseClient, userId: string): CloudStorage {
  const uploaded = new Map<string, string>()
  const knownImages = new Map<string, string[]>()
  const baseUrl = client.storage.from(BUCKET).getPublicUrl('').data.publicUrl
  const userPrefix = `${userId}/`

  /** Extracts `<userId>/<file>.jpg` from a public Storage URL belonging to this user. */
  function ownStoragePaths(activity: Activity): string[] {
    const paths: string[] = []
    for (const url of collectImages(activity)) {
      if (!url.startsWith(baseUrl)) continue
      const rel = url.slice(baseUrl.length).split('?')[0] ?? ''
      if (rel.startsWith(userPrefix)) paths.push(rel)
    }
    return paths
  }

  /** Best-effort removal of Storage images no longer referenced by any of this user's activities. */
  async function pruneUnreferenced(candidatePaths: string[]): Promise<void> {
    if (candidatePaths.length === 0) return
    try {
      const { data, error } = await client.rpc('unreferenced_image_paths', {
        candidate_paths: candidatePaths,
      })
      if (error || !Array.isArray(data) || data.length === 0) return
      const orphans = data.filter(
        (p): p is string => typeof p === 'string' && p.startsWith(userPrefix),
      )
      if (orphans.length > 0) await client.storage.from(BUCKET).remove(orphans)
    } catch {
      // Cleanup is best-effort and must never fail saving or deleting an activity.
    }
  }

  /**
   * Moves an embedded image to cloud storage and returns its URL. Files are
   * named after their content, so the same image is stored once per account.
   */
  async function upload(image: string): Promise<string> {
    // Only the JPEGs the app produces go to storage; anything else stays inline.
    if (!isDataImage(image) || !image.startsWith('data:image/jpeg')) return image
    const known = uploaded.get(image)
    if (known) return known

    const blob = await (await fetch(image)).blob()
    if (!(await isValidJpegBlob(blob))) throw new Error('Invalid JPEG image header')
    const path = `${userId}/${await sha256(blob)}.jpg`
    const { error } = await client.storage
      .from(BUCKET)
      .upload(path, blob, { contentType: 'image/jpeg', upsert: false })
    // "Already exists" means this exact image was uploaded before: fine.
    const duplicate = error && 'statusCode' in error && String(error.statusCode) === '409'
    if (error && !duplicate && !/exists/i.test(error.message)) throw error

    const url = client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    uploaded.set(image, url)
    return url
  }

  return {
    async list() {
      const { data, error } = await client
        .from(TABLE)
        .select('data')
        .eq('owner_id', userId)
        .order('updated_at', { ascending: false })
      if (error) throw error
      const activities = data
        .map((row) => readable(client, row.data))
        .filter((activity) => activity !== undefined)
      for (const activity of activities) knownImages.set(activity.id, ownStoragePaths(activity))
      return activities
    },
    async get(id) {
      const { data, error } = await client
        .from(TABLE)
        .select('data')
        .eq('id', id)
        .eq('owner_id', userId)
        .maybeSingle()
      if (error) throw error
      const activity = readable(client, data?.data)
      if (activity) knownImages.set(activity.id, ownStoragePaths(activity))
      return activity
    },
    async save(activity, options) {
      const previous = knownImages.get(activity.id) ?? []
      const data = await mapImages(activity, upload)
      // A save given up on must not write the row later, over a newer one.
      options?.signal?.throwIfAborted()
      // Columns left out (is_public) keep their value when the row exists.
      let request = client.from(TABLE).upsert({ id: activity.id, owner_id: userId, data })
      if (options?.signal) request = request.abortSignal(options.signal)
      const { error } = await request
      if (error) throw error
      const next = ownStoragePaths(data)
      knownImages.set(activity.id, next)
      const removed = previous.filter((p) => !next.includes(p))
      void pruneUnreferenced(removed)
    },
    async update(activity, options) {
      const previous = knownImages.get(activity.id) ?? []
      const data = await mapImages(activity, upload)
      options?.signal?.throwIfAborted()
      // An update, never an upsert: with no row left, the database writes nothing.
      let request = client
        .from(TABLE)
        .update({ data })
        .eq('id', activity.id)
        .eq('owner_id', userId)
        .select('id')
      if (options?.signal) request = request.abortSignal(options.signal)
      const { data: rows, error } = await request
      if (error) throw error
      if (rows.length > 0) {
        const next = ownStoragePaths(data)
        knownImages.set(activity.id, next)
        const removed = previous.filter((p) => !next.includes(p))
        void pruneUnreferenced(removed)
        return true
      }
      // No row matched. That is also what the database answers when the
      // session now belongs to another account, so "deleted" is said only
      // while this account is still the one signed in.
      const { data: current } = await client.auth.getSession()
      if (current.session?.user.id !== userId) throw new Error('Not signed in to this account')
      return false
    },
    async remove(id) {
      let candidates = knownImages.get(id)
      if (!candidates) {
        const { data } = await client
          .from(TABLE)
          .select('data')
          .eq('id', id)
          .eq('owner_id', userId)
          .maybeSingle()
        const current = readable(client, data?.data)
        candidates = current ? ownStoragePaths(current) : []
      }
      const { error } = await client.from(TABLE).delete().eq('id', id).eq('owner_id', userId)
      if (error) throw error
      knownImages.delete(id)
      void pruneUnreferenced(candidates)
    },
    async isShared(id) {
      const { data, error } = await client
        .from(TABLE)
        .select('is_public')
        .eq('id', id)
        .eq('owner_id', userId)
        .maybeSingle()
      if (error) throw error
      return data?.is_public === true
    },
    async setShared(id, shared) {
      const { error } = await client
        .from(TABLE)
        .update({ is_public: shared })
        .eq('id', id)
        .eq('owner_id', userId)
      if (error) throw error
    },
    async deleteAllImages() {
      const bucket = client.storage.from(BUCKET)
      while (true) {
        const { data, error } = await bucket.list(userId, { limit: 100 })
        if (error) throw error
        if (!data || data.length === 0) break
        const paths = data.map((file) => `${userId}/${file.name}`)
        const removed = await bucket.remove(paths)
        if (removed.error) throw removed.error
        if (data.length < 100) break
      }
      uploaded.clear()
      knownImages.clear()
    },
  }
}

/** A shared activity, readable by anyone who has its id. Undefined if not shared. */
export async function fetchSharedActivity(
  client: SupabaseClient,
  id: string,
): Promise<Activity | undefined> {
  const { data, error } = await client.rpc('get_public_activity', { activity_id: id })
  if (error) throw error
  return readable(client, data)
}

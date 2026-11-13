import type { SupabaseClient } from '@supabase/supabase-js'
import { isDataImage, mapImages } from '@/core/imageRefs'
import type { ActivityStorage } from '@/core/storage'
import type { Activity } from '@/core/types'
import { validateActivity } from '@/core/validate'

const TABLE = 'activities'
const BUCKET = 'activity-images'

/** Account storage: everything the device storage does, plus sharing by link. */
export interface CloudStorage extends ActivityStorage {
  isShared(id: string): Promise<boolean>
  setShared(id: string, shared: boolean): Promise<void>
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
  const strip = (node: unknown, property?: string): unknown => {
    if (typeof node === 'string') {
      return property !== 'image' || isDataImage(node) || node.startsWith(ours) ? node : ''
    }
    if (Array.isArray(node)) return node.map((item) => strip(item))
    if (node && typeof node === 'object') {
      return Object.fromEntries(Object.entries(node).map(([key, item]) => [key, strip(item, key)]))
    }
    return node
  }
  return strip(result.activity) as Activity
}

async function sha256(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function createCloudStorage(client: SupabaseClient, userId: string): CloudStorage {
  const uploaded = new Map<string, string>()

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
      return data
        .map((row) => readable(client, row.data))
        .filter((activity) => activity !== undefined)
    },
    async get(id) {
      const { data, error } = await client
        .from(TABLE)
        .select('data')
        .eq('id', id)
        .eq('owner_id', userId)
        .maybeSingle()
      if (error) throw error
      return readable(client, data?.data)
    },
    async save(activity) {
      const data = await mapImages(activity, upload)
      // Columns left out (is_public) keep their value when the row exists.
      const { error } = await client.from(TABLE).upsert({ id: activity.id, owner_id: userId, data })
      if (error) throw error
    },
    async remove(id) {
      const { error } = await client.from(TABLE).delete().eq('id', id).eq('owner_id', userId)
      if (error) throw error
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

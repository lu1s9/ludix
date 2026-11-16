import { createStore, del, get, set, values, type UseStore } from 'idb-keyval'
import type { Activity } from './types'
import { validateActivity } from './validate'

/**
 * Where activities are kept. Async on purpose: the browser database and the
 * future cloud backend share this interface.
 */
export interface ActivityStorage {
  /** All readable activities, most recently updated first. */
  list(): Promise<Activity[]>
  get(id: string): Promise<Activity | undefined>
  /**
   * Creates the activity, or replaces the one with the same id. A storage that
   * goes over the network stops the request when `signal` aborts.
   */
  save(activity: Activity, options?: { signal?: AbortSignal }): Promise<void>
  /**
   * Replaces the activity with the same id. When there is none it writes
   * nothing and resolves false: unlike `save`, it cannot bring back an
   * activity that was deleted meanwhile.
   */
  update(activity: Activity, options?: { signal?: AbortSignal }): Promise<boolean>
  remove(id: string): Promise<void>
}

// The database keeps the project's first working name. Renaming it would
// leave everyone's saved activities behind in the old one.
export function createIndexedDbStorage(databaseName = 'creador-recursos'): ActivityStorage {
  // Opened on first use so importing this module never touches the database.
  let store: UseStore | undefined
  const useStore = () => (store ??= createStore(databaseName, 'activities'))

  // Records that fail validation are skipped, never deleted: a future
  // version may know how to migrate them.
  const readable = (record: unknown): Activity | undefined => {
    const result = validateActivity(record)
    return result.ok ? result.activity : undefined
  }

  return {
    async list() {
      const records = await values<unknown>(useStore())
      return records
        .map(readable)
        .filter((activity) => activity !== undefined)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },
    async get(id) {
      return readable(await get<unknown>(id, useStore()))
    },
    async save(activity) {
      await set(activity.id, activity, useStore())
    },
    async update(activity) {
      if ((await get<unknown>(activity.id, useStore())) === undefined) return false
      await set(activity.id, activity, useStore())
      return true
    },
    async remove(id) {
      await del(id, useStore())
    },
  }
}

export const storage: ActivityStorage = createIndexedDbStorage()

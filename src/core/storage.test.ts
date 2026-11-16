import 'fake-indexeddb/auto'
import { set, createStore } from 'idb-keyval'
import { beforeEach, describe, expect, it } from 'vitest'
import { createActivity } from './activity'
import { createIndexedDbStorage, type ActivityStorage } from './storage'
import type { Activity } from './types'

let databaseName: string
let storage: ActivityStorage
let counter = 0

function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    ...createActivity('multiple-choice', { questions: [], shuffle: false }, 'es'),
    ...overrides,
  }
}

beforeEach(() => {
  databaseName = `test-${counter++}`
  storage = createIndexedDbStorage(databaseName)
})

describe('IndexedDB storage', () => {
  it('returns a saved activity by id', async () => {
    const saved = activity({ title: { es: 'Capitals' } })
    await storage.save(saved)
    expect(await storage.get(saved.id)).toEqual(saved)
  })

  it('returns undefined for an unknown id', async () => {
    expect(await storage.get('missing')).toBeUndefined()
  })

  it('replaces an activity saved again with the same id', async () => {
    const saved = activity({ title: { es: 'Before' } })
    await storage.save(saved)
    await storage.save({ ...saved, title: { es: 'After' } })
    expect((await storage.list()).map((item) => item.title.es)).toEqual(['After'])
  })

  it('lists activities with the most recently updated first', async () => {
    await storage.save(activity({ title: { es: 'Old' }, updatedAt: '2026-01-01T00:00:00.000Z' }))
    await storage.save(activity({ title: { es: 'New' }, updatedAt: '2026-03-01T00:00:00.000Z' }))
    await storage.save(activity({ title: { es: 'Middle' }, updatedAt: '2026-02-01T00:00:00.000Z' }))
    expect((await storage.list()).map((item) => item.title.es)).toEqual(['New', 'Middle', 'Old'])
  })

  it('updates an activity it has, and writes nothing for one it does not', async () => {
    const saved = activity()
    await storage.save(saved)
    const renamed = { ...saved, title: { es: 'Renamed' } }
    expect(await storage.update(renamed)).toBe(true)
    expect(await storage.get(saved.id)).toEqual(renamed)

    const unknown = activity()
    expect(await storage.update(unknown)).toBe(false)
    expect(await storage.get(unknown.id)).toBeUndefined()
  })

  it('removes an activity', async () => {
    const saved = activity()
    await storage.save(saved)
    await storage.remove(saved.id)
    expect(await storage.get(saved.id)).toBeUndefined()
    expect(await storage.list()).toEqual([])
  })

  it('keeps data across storage instances on the same database', async () => {
    const saved = activity({ title: { es: 'Persisted' } })
    await storage.save(saved)
    expect(await createIndexedDbStorage(databaseName).get(saved.id)).toEqual(saved)
  })

  it('skips records that are not valid activities', async () => {
    const saved = activity({ title: { es: 'Valid' } })
    await storage.save(saved)
    await set('broken', { title: 'No shape' }, createStore(databaseName, 'activities'))
    expect(await storage.list()).toEqual([saved])
    expect(await storage.get('broken')).toBeUndefined()
  })
})

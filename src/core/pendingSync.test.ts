import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createActivity } from './activity'
import {
  createPendingStorage,
  keepPending,
  keepThenUpload,
  loadWithPending,
  saveUnlessOlder,
  uploadAllPending,
  uploadKept,
} from './pendingSync'
import { createIndexedDbStorage, type ActivityStorage } from './storage'
import type { Activity } from './types'

let counter = 0
let device: ActivityStorage
let pending: ActivityStorage
let cloud: ActivityStorage & { failing: boolean; refusing: boolean; saves: Activity[] }

function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    ...createActivity('multiple-choice', { questions: [], shuffle: false }, 'es'),
    ...overrides,
  }
}

/** Stands in for the account: a storage that can be made to fail like a dropped network. */
function fakeCloud(name: string) {
  const inner = createIndexedDbStorage(name)
  const check = () => {
    if (fake.failing) throw new Error('network')
  }
  const fake = {
    failing: false,
    /** The account answers, but turns down what is saved to it. */
    refusing: false,
    saves: [] as Activity[],
    async list() {
      check()
      return inner.list()
    },
    async get(id: string) {
      check()
      return inner.get(id)
    },
    async save(item: Activity) {
      check()
      if (fake.refusing) throw new Error('refused')
      fake.saves.push(item)
      await inner.save(item)
    },
    async update(item: Activity) {
      check()
      if (fake.refusing) throw new Error('refused')
      if (!(await inner.get(item.id))) return false
      fake.saves.push(item)
      await inner.save(item)
      return true
    },
    async remove(id: string) {
      check()
      await inner.remove(id)
    },
  }
  return fake
}

beforeEach(() => {
  counter++
  device = createIndexedDbStorage(`device-${counter}`)
  pending = createPendingStorage(`user-${counter}`)
  cloud = fakeCloud(`cloud-${counter}`)
})

describe('pending changes of an account activity', () => {
  it('are kept apart from the activities of the device', async () => {
    const edited = activity()
    await pending.save(edited)
    expect(await device.list()).toEqual([])
    expect(await createIndexedDbStorage().list()).toEqual([])
  })

  it('are kept apart for each account', async () => {
    await pending.save(activity())
    expect(await createPendingStorage(`someone-else-${counter}`).list()).toEqual([])
  })

  it('stay in the browser when the upload fails', async () => {
    const edited = activity({ title: { es: 'Edited' } })
    cloud.failing = true
    await expect(keepThenUpload(pending, cloud, edited)).rejects.toThrow('network')
    expect(await pending.get(edited.id)).toEqual(edited)
  })

  it('are cleared once uploaded', async () => {
    const created = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    await cloud.save(created)
    const edited = { ...created, updatedAt: '2026-01-02T00:00:00.000Z' }
    expect(await keepThenUpload(pending, cloud, edited)).toBe(true)
    expect(cloud.saves).toEqual([created, edited])
    expect(await pending.list()).toEqual([])
  })

  it('are not cleared by the upload of an older version', async () => {
    const older = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    const newer = { ...older, updatedAt: '2026-01-02T00:00:00.000Z' }
    // The newer change is kept while the older upload is still on its way.
    await cloud.save(older)
    const slowCloud: ActivityStorage = {
      ...cloud,
      async update(item) {
        await pending.save(newer)
        return cloud.update(item)
      },
    }
    await keepThenUpload(pending, slowCloud, older)
    expect(await pending.get(older.id)).toEqual(newer)
  })
})

describe('saveUnlessOlder', () => {
  it('saves an activity the account does not have', async () => {
    const item = activity()
    await saveUnlessOlder(cloud, item)
    expect(cloud.saves).toEqual([item])
  })

  it('replaces an older copy', async () => {
    const old = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    await cloud.save(old)
    const recent = { ...old, updatedAt: '2026-01-02T00:00:00.000Z' }
    await saveUnlessOlder(cloud, recent)
    expect(await cloud.get(old.id)).toEqual(recent)
  })

  it('never overwrites a copy that is newer or just as recent', async () => {
    const recent = activity({ updatedAt: '2026-01-02T00:00:00.000Z', title: { es: 'Cloud' } })
    await cloud.save(recent)
    await saveUnlessOlder(cloud, { ...recent, updatedAt: '2026-01-01T00:00:00.000Z', title: {} })
    await saveUnlessOlder(cloud, { ...recent, title: { es: 'Same date' } })
    expect(await cloud.get(recent.id)).toEqual(recent)
  })
})

describe('loadWithPending', () => {
  it('returns the account copy when nothing is pending', async () => {
    const item = activity()
    await cloud.save(item)
    expect(await loadWithPending(pending, cloud, item.id)).toEqual({
      activity: item,
      unsynced: false,
    })
  })

  it('returns nothing for an unknown activity', async () => {
    expect(await loadWithPending(pending, cloud, 'missing')).toEqual({
      activity: undefined,
      unsynced: false,
    })
  })

  it('uploads a left-over copy that is newer, with the date it was written', async () => {
    const old = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    await cloud.save(old)
    const edited = { ...old, updatedAt: '2026-01-02T00:00:00.000Z', title: { es: 'Edited' } }
    await pending.save(edited)

    expect(await loadWithPending(pending, cloud, old.id)).toEqual({
      activity: edited,
      unsynced: false,
    })
    expect(cloud.saves).toEqual([old, edited])
    expect(await cloud.get(old.id)).toEqual(edited)
    expect(await pending.list()).toEqual([])
  })

  it('discards a left-over copy the account has overtaken, leaving the account untouched', async () => {
    const stale = activity({ updatedAt: '2026-01-01T00:00:00.000Z', title: { es: 'Stale' } })
    await pending.save(stale)
    const recent = { ...stale, updatedAt: '2026-01-02T00:00:00.000Z', title: { es: 'Recent' } }
    await cloud.save(recent)

    expect(await loadWithPending(pending, cloud, stale.id)).toEqual({
      activity: recent,
      unsynced: false,
    })
    expect(cloud.saves).toEqual([recent])
    expect(await cloud.get(stale.id)).toEqual(recent)
    expect(await pending.list()).toEqual([])
  })

  it('does not open a left-over copy while the account cannot be read', async () => {
    const stale = activity({ updatedAt: '2026-01-01T00:00:00.000Z', title: { es: 'Stale' } })
    await pending.save(stale)
    const recent = { ...stale, updatedAt: '2026-01-02T00:00:00.000Z', title: { es: 'Recent' } }
    await cloud.save(recent)

    // The first read fails: nothing is opened, and the copy waits.
    cloud.failing = true
    await expect(loadWithPending(pending, cloud, stale.id)).rejects.toThrow('network')
    expect(await pending.get(stale.id)).toEqual(stale)

    // Once the account answers, its newer copy wins and is never written over.
    cloud.failing = false
    expect(await loadWithPending(pending, cloud, stale.id)).toEqual({
      activity: recent,
      unsynced: false,
    })
    expect(cloud.saves).toEqual([recent])
    expect(await cloud.get(stale.id)).toEqual(recent)
    expect(await pending.list()).toEqual([])
  })

  it('opens a newer left-over copy as unsynced when the account will not take it', async () => {
    const old = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    await cloud.save(old)
    const edited = { ...old, updatedAt: '2026-01-02T00:00:00.000Z', title: { es: 'Edited' } }
    await pending.save(edited)

    cloud.refusing = true
    expect(await loadWithPending(pending, cloud, old.id)).toEqual({
      activity: edited,
      unsynced: true,
    })
    // Neither copy is lost: the account keeps its own and the browser keeps the newer one.
    expect(await cloud.get(old.id)).toEqual(old)
    expect(await pending.get(old.id)).toEqual(edited)
  })

  it('fails when the account cannot be reached and nothing is pending', async () => {
    cloud.failing = true
    await expect(loadWithPending(pending, cloud, 'any')).rejects.toThrow('network')
  })
})

describe('an upload that never answers', () => {
  /** An account whose saves hang, like a server that accepts the connection and goes quiet. */
  function hanging(inner: ActivityStorage) {
    const signals: (AbortSignal | undefined)[] = []
    const remote: ActivityStorage = {
      ...inner,
      update: (_item, options) => {
        signals.push(options?.signal)
        return new Promise<boolean>(() => {})
      },
    }
    return { remote, signals }
  }

  it('gives up after the time limit, cancels the request and keeps the browser copy', async () => {
    const item = activity()
    await cloud.save(item)
    await pending.save(item)
    const { remote, signals } = hanging(cloud)

    await expect(uploadKept(pending, remote, item, { timeoutMs: 20 })).rejects.toThrow('timed out')
    expect(signals[0]?.aborted).toBe(true)
    expect(await pending.get(item.id)).toEqual(item)
  })

  it('does not hold up the next upload of the same activity', async () => {
    const item = activity()
    await cloud.save(item)
    await pending.save(item)
    const { remote } = hanging(cloud)
    await expect(uploadKept(pending, remote, item, { timeoutMs: 20 })).rejects.toThrow()

    await uploadKept(pending, cloud, item, { timeoutMs: 20 })
    expect(await cloud.get(item.id)).toEqual(item)
    expect(await pending.list()).toEqual([])
  })
})

describe('writes to the browser copy', () => {
  /** A storage whose first save takes longer than the ones after it. */
  function slowFirstSave(inner: ActivityStorage): ActivityStorage {
    let first = true
    return {
      ...inner,
      async save(item) {
        if (first) {
          first = false
          await new Promise((resolve) => setTimeout(resolve, 20))
        }
        await inner.save(item)
      },
    }
  }

  it('land in the order they were asked for', async () => {
    const slow = slowFirstSave(pending)
    const older = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    const newer = { ...older, updatedAt: '2026-01-02T00:00:00.000Z' }
    await Promise.all([keepPending(slow, older), keepPending(slow, newer)])
    expect(await pending.get(older.id)).toEqual(newer)
  })

  it('are not removed by an upload that ends while a newer one is being written', async () => {
    const older = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    const newer = { ...older, updatedAt: '2026-01-02T00:00:00.000Z' }
    await cloud.save(older)
    await keepPending(pending, older)
    await Promise.all([uploadKept(pending, cloud, older), keepPending(pending, newer)])
    expect(await pending.get(older.id)).toEqual(newer)
  })
})

describe('uploadAllPending', () => {
  it('uploads what is newer, drops what is stale, and keeps what could not go up', async () => {
    const edited = activity({ updatedAt: '2026-01-02T00:00:00.000Z' })
    await cloud.save({ ...edited, updatedAt: '2026-01-01T00:00:00.000Z' })
    const stale = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    const recent = { ...stale, updatedAt: '2026-01-03T00:00:00.000Z' }
    await cloud.save(recent)
    await pending.save(edited)
    await pending.save(stale)

    await uploadAllPending(pending, cloud)
    expect(await cloud.get(edited.id)).toEqual(edited)
    expect(await cloud.get(stale.id)).toEqual(recent)
    expect(await pending.list()).toEqual([])

    const offline = activity()
    await cloud.save(offline)
    await pending.save(offline)
    cloud.failing = true
    await uploadAllPending(pending, cloud)
    expect(await pending.get(offline.id)).toEqual(offline)
  })
})

describe('an activity deleted from another device', () => {
  /** In the account once, edited here without uploading, then deleted elsewhere. */
  async function deletedElsewhere() {
    const created = activity({ updatedAt: '2026-01-01T00:00:00.000Z' })
    await cloud.save(created)
    const edited = { ...created, updatedAt: '2026-01-02T00:00:00.000Z', title: { es: 'Edited' } }
    await pending.save(edited)
    await cloud.remove(created.id)
    cloud.saves.length = 0
    return edited
  }

  it('is not brought back when it is opened: the left-over copy is dropped', async () => {
    const edited = await deletedElsewhere()
    expect(await loadWithPending(pending, cloud, edited.id)).toEqual({
      activity: undefined,
      unsynced: false,
    })
    expect(cloud.saves).toEqual([])
    expect(await cloud.list()).toEqual([])
    expect(await pending.list()).toEqual([])
  })

  it('is not brought back when My activities loads: the left-over copy is dropped', async () => {
    await deletedElsewhere()
    await uploadAllPending(pending, cloud)
    expect(cloud.saves).toEqual([])
    expect(await cloud.list()).toEqual([])
    expect(await pending.list()).toEqual([])
  })

  it('is reported by an upload from the open Editor, which writes nothing and keeps its copy', async () => {
    const edited = await deletedElsewhere()
    expect(await uploadKept(pending, cloud, edited)).toBe(false)
    expect(await cloud.list()).toEqual([])
    // Still in the browser: the Editor offers to recover it.
    expect(await pending.get(edited.id)).toEqual(edited)
  })

  it('keeps the left-over copy while the account cannot say whether it is gone', async () => {
    const edited = await deletedElsewhere()
    cloud.failing = true
    await uploadAllPending(pending, cloud)
    await expect(loadWithPending(pending, cloud, edited.id)).rejects.toThrow('network')
    expect(await pending.get(edited.id)).toEqual(edited)
  })
})

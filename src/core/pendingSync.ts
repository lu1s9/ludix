// Changes to an account activity that have not reached the account yet.
//
// With an account, the Editor writes each change here first and uploads it
// after. A copy stays here only while its upload is missing: it is removed
// once uploaded, and uploaded later (when the activity is opened again or My
// activities loads) if the tab was closed first.
//
// The account has every activity before its Editor opens (it is created
// there), so these changes go up as updates. An update that finds nothing
// means the activity was deleted from another device: the deletion stands,
// and the copy is never uploaded as if it were new.
//
// These copies live in a browser database of their own, one per account, so
// they are never listed as activities "on this device" nor offered by "move
// to my account", and one account never sees another's.
import { createIndexedDbStorage, type ActivityStorage } from './storage'
import type { Activity } from './types'

export function createPendingStorage(userId: string): ActivityStorage {
  return createIndexedDbStorage(`ludix-pending-${userId}`)
}

/**
 * Runs `task` while no other tab of this browser is syncing the same
 * activity, so an older copy read in one tab cannot be uploaded over a newer
 * one saved from another. Browsers without locks run it directly.
 */
async function withSyncLock<T>(id: string, task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  return locks ? locks.request(`ludix-sync-${id}`, task) : task()
}

/** The last write to each browser copy store, so the next one waits for it. */
const writes = new WeakMap<ActivityStorage, Promise<unknown>>()

/**
 * Runs the writes to one pending store one after another, in the order they
 * were asked for. Otherwise an older copy could land after a newer one, or a
 * finished upload could remove a copy written between its check and its removal.
 */
function inOrder<T>(pending: ActivityStorage, task: () => Promise<T>): Promise<T> {
  const result = (writes.get(pending) ?? Promise.resolve()).then(task, task)
  writes.set(
    pending,
    result.catch(() => undefined),
  )
  return result
}

/** Keeps a change in the browser until it is uploaded. */
export function keepPending(pending: ActivityStorage, activity: Activity): Promise<void> {
  return inOrder(pending, () => pending.save(activity))
}

/** Removes the pending copy, unless a newer change was kept meanwhile. */
async function clearIfSame(pending: ActivityStorage, uploaded: Activity): Promise<void> {
  try {
    await inOrder(pending, async () => {
      const kept = await pending.get(uploaded.id)
      if (kept && kept.updatedAt === uploaded.updatedAt) await pending.remove(uploaded.id)
    })
  } catch {
    // A copy left behind is harmless: it is dropped the next time the
    // activity loads, because the account has it already.
  }
}

/**
 * Saves `activity` to `remote` unless the copy there is at least as recent.
 * This is the one rule for bringing a browser copy into an account: "move to
 * my account" and the pending changes both use it.
 */
export async function saveUnlessOlder(remote: ActivityStorage, activity: Activity): Promise<void> {
  const existing = await remote.get(activity.id)
  if (!existing || existing.updatedAt < activity.updatedAt) await remote.save(activity)
}

/** How long an upload may take before it counts as failed. */
export const UPLOAD_TIMEOUT_MS = 30_000

/**
 * Updates the activity in the account, giving up after `timeoutMs`. Resolves
 * false when the account no longer has it. A server that accepts the
 * connection and then goes quiet would otherwise leave the save waiting for
 * ever, with no failure to retry and the sync lock never released. Giving up
 * also cancels the request, so it cannot write the row later over a newer one.
 */
async function updateWithin(
  remote: ActivityStorage,
  activity: Activity,
  timeoutMs: number,
): Promise<boolean> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new Error('The upload timed out'))
    }, timeoutMs)
  })
  const saving = remote.update(activity, { signal: controller.signal })
  // The cancelled request settles on its own time; nobody is waiting for it.
  saving.catch(() => undefined)
  try {
    return await Promise.race([saving, limit])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Uploads a change that is already kept as pending, then clears it. Resolves
 * false when the activity was deleted from the account meanwhile: nothing is
 * written, and the copy stays so the Editor that holds it can offer it back.
 */
export async function uploadKept(
  pending: ActivityStorage,
  remote: ActivityStorage,
  activity: Activity,
  { timeoutMs = UPLOAD_TIMEOUT_MS } = {},
): Promise<boolean> {
  return withSyncLock(activity.id, async () => {
    const found = await updateWithin(remote, activity, timeoutMs)
    if (found) await clearIfSame(pending, activity)
    return found
  })
}

/**
 * Keeps a change in the browser, then uploads it. If the upload fails, the
 * copy stays. Resolves false when the account no longer has the activity.
 */
export async function keepThenUpload(
  pending: ActivityStorage,
  remote: ActivityStorage,
  activity: Activity,
): Promise<boolean> {
  await keepPending(pending, activity)
  return uploadKept(pending, remote, activity)
}

/**
 * Brings a copy left in the browser into the account, with the date it was
 * written, unless the account already has something at least as recent or no
 * longer has the activity; then the copy is discarded. Rejects, keeping the
 * copy, when the account cannot be reached. The caller holds the sync lock.
 */
async function syncLeftOver(
  pending: ActivityStorage,
  remote: ActivityStorage,
  id: string,
): Promise<void> {
  const kept = await pending.get(id).catch(() => undefined)
  if (!kept) return
  const existing = await remote.get(id)
  // The update itself tells whether the activity is still there: one the
  // account cannot read back is not taken for a deleted one.
  if (!existing || existing.updatedAt < kept.updatedAt) await remote.update(kept)
  await clearIfSame(pending, kept)
}

export interface LoadedActivity {
  activity: Activity | undefined
  /** `activity` is a browser copy the account does not have yet. */
  unsynced: boolean
}

/**
 * The activity to open in the Editor. A copy a closed tab left in the browser
 * is settled first: uploaded if it is newer, discarded if the account has
 * moved on or the activity was deleted from another device (then nothing
 * opens, as for any activity that does not exist).
 *
 * While the account cannot be read this rejects and opens nothing, even with
 * a copy in the browser: editing that copy without knowing what the account
 * holds could later put it over newer work done elsewhere. The copy stays and
 * is settled on the next try.
 *
 * When the account can be read but will not take the newer copy, that copy is
 * what opens, marked `unsynced`: it is known to be the latest, and refusing to
 * open it would leave the person unable to reach or fix it.
 */
export async function loadWithPending(
  pending: ActivityStorage,
  remote: ActivityStorage,
  id: string,
  { timeoutMs = UPLOAD_TIMEOUT_MS } = {},
): Promise<LoadedActivity> {
  return withSyncLock(id, async () => {
    const kept = await pending.get(id).catch(() => undefined)
    const existing = await remote.get(id)
    if (!kept) return { activity: existing, unsynced: false }
    if (existing && existing.updatedAt >= kept.updatedAt) {
      await clearIfSame(pending, kept)
      return { activity: existing, unsynced: false }
    }
    let found: boolean
    try {
      found = await updateWithin(remote, kept, timeoutMs)
    } catch {
      return { activity: kept, unsynced: true }
    }
    await clearIfSame(pending, kept)
    return { activity: found ? await remote.get(id) : undefined, unsynced: false }
  })
}

/**
 * Uploads every pending change left behind by a closed tab. Best effort: what
 * cannot be uploaded now stays pending.
 */
export async function uploadAllPending(
  pending: ActivityStorage,
  remote: ActivityStorage,
): Promise<void> {
  const left = await pending.list().catch(() => [])
  for (const { id } of left) {
    // Read again inside the lock: an open Editor may have uploaded it by now.
    await withSyncLock(id, () => syncLeftOver(pending, remote, id)).catch(() => undefined)
  }
}

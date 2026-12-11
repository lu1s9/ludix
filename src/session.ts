// Who is signed in, and where their activities are kept.
import type { Session } from '@supabase/supabase-js'
import { ref, shallowRef } from 'vue'
import { cloudEnabled, getClient } from './cloud/client'
import { createCloudStorage, fetchSharedActivity, type CloudStorage } from './cloud/storage'
import { createPendingStorage } from './core/pendingSync'
import { storage as deviceStorage, type ActivityStorage } from './core/storage'
import type { Activity } from './core/types'

export const user = ref<{ id: string; email: string }>()
/** Account storage while signed in; undefined otherwise. */
export const cloudStorage = shallowRef<CloudStorage>()
/**
 * Changes of the account's activities kept in this browser until they are
 * uploaded (see core/pendingSync). Defined exactly while `cloudStorage` is.
 */
export const pendingStorage = shallowRef<ActivityStorage>()

async function start() {
  if (!cloudEnabled) return
  try {
    const client = await getClient()
    const apply = (session: Session | null) => {
      const next = session?.user
      // Token refreshes fire this too; only a different account matters.
      if (next?.id === user.value?.id) return
      user.value = next ? { id: next.id, email: next.email ?? '' } : undefined
      cloudStorage.value = next ? createCloudStorage(client, next.id) : undefined
      pendingStorage.value = next ? createPendingStorage(next.id) : undefined
    }
    apply((await client.auth.getSession()).data.session)
    client.auth.onAuthStateChange((_event, session) => apply(session))
  } catch {
    // Without a reachable backend the app keeps working on the device.
  }
}

/** Resolves once it is known whether someone is signed in. */
export const sessionReady: Promise<void> = start()

/** The account's storage while signed in, the device's otherwise. */
export async function activeStorage(): Promise<ActivityStorage> {
  await sessionReady
  return cloudStorage.value ?? deviceStorage
}

/**
 * Where the Editor reads and writes an activity: the active storage and, with
 * an account, the browser copy of what is not uploaded yet. Taken together so
 * both belong to the same account even if the person signs out later.
 */
export async function editingStorage(): Promise<{
  storage: ActivityStorage
  pending?: ActivityStorage
}> {
  await sessionReady
  const cloud = cloudStorage.value
  return cloud ? { storage: cloud, pending: pendingStorage.value } : { storage: deviceStorage }
}

/**
 * An activity to play: the user's own, or one shared with a link. Undefined
 * when it does not exist or is not shared; rejects when that could not be
 * found out (no connection, server down), which is worth trying again.
 */
export async function loadPlayable(id: string): Promise<Activity | undefined> {
  let ownFailure: unknown
  const own = await (await activeStorage()).get(id).catch((error: unknown) => {
    ownFailure = error ?? new Error('Storage not available')
    return undefined
  })
  if (own) return own
  const shared = cloudEnabled ? await fetchSharedActivity(await getClient(), id) : undefined
  if (!shared && ownFailure) throw ownFailure
  return shared
}

/** Like `loadPlayable`, for callers that treat a failure as "not found". */
export async function findPlayable(id: string): Promise<Activity | undefined> {
  return loadPlayable(id).catch(() => undefined)
}

export async function signInWithEmail(email: string, redirectTo: string): Promise<void> {
  const client = await getClient()
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo },
  })
  if (error) throw error
}

export async function verifyEmailCode(email: string, token: string): Promise<void> {
  const client = await getClient()
  const { error } = await client.auth.verifyOtp({
    email,
    token: token.replace(/\s+/g, ''),
    type: 'email',
  })
  if (error) throw error
}

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  const client = await getClient()
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  })
  if (error) throw error
}

export async function signOut(): Promise<void> {
  const client = await getClient()
  await client.auth.signOut()
}

export { deviceStorage }

// Who is signed in, and where their activities are kept.
import type { Session } from '@supabase/supabase-js'
import { ref, shallowRef } from 'vue'
import { cloudEnabled, getClient } from './cloud/client'
import { createCloudStorage, fetchSharedActivity, type CloudStorage } from './cloud/storage'
import { storage as deviceStorage, type ActivityStorage } from './core/storage'
import type { Activity } from './core/types'

export const user = ref<{ id: string; email: string }>()
/** Account storage while signed in; undefined otherwise. */
export const cloudStorage = shallowRef<CloudStorage>()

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

/** An activity to play: the user's own, or one shared with a link. */
export async function findPlayable(id: string): Promise<Activity | undefined> {
  const own = await (await activeStorage()).get(id).catch(() => undefined)
  if (own || !cloudEnabled) return own
  return fetchSharedActivity(await getClient(), id).catch(() => undefined)
}

export async function signInWithEmail(email: string, redirectTo: string): Promise<void> {
  const client = await getClient()
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo },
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

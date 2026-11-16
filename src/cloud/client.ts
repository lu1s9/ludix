import type { SupabaseClient } from '@supabase/supabase-js'
import { withTimeout } from './timeout'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * False when the build has no Supabase settings. The app then works exactly
 * as it does without an account: everything stays on the device.
 */
export const cloudEnabled = Boolean(url && key)

export const googleSignInEnabled = import.meta.env.VITE_AUTH_GOOGLE === 'true'

let client: Promise<SupabaseClient> | undefined

/** The Supabase client, downloaded on first use to keep the first load light. */
export function getClient(): Promise<SupabaseClient> {
  if (!url || !key) return Promise.reject(new Error('Cloud features are not configured'))
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    // Every request gets a time limit, so nothing waits for ever on a silent server.
    createClient(url, key, { global: { fetch: withTimeout((input, init) => fetch(input, init)) } }),
  )
  return client
}

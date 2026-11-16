// The state of one request: waiting, done or failed, and how many times it
// has been tried. Works without a DOM, so it can be tested with fake timers.
import { getCurrentScope, onScopeDispose, ref, shallowRef } from 'vue'

export type RequestState = 'idle' | 'loading' | 'success' | 'error'

/** A wait shorter than this shows nothing, so quick answers do not flicker. */
export const SLOW_AFTER_MS = 300

export function useRequest<A extends unknown[], T>(
  action: (...args: A) => Promise<T>,
  slowAfter = SLOW_AFTER_MS,
) {
  const state = ref<RequestState>('idle')
  /** Times the current request has been tried: 1 for the first run, +1 per retry. */
  const attempts = ref(0)
  const data = shallowRef<T>()
  const error = shallowRef<unknown>()
  /** The wait is long enough to show a skeleton. */
  const slow = ref(false)

  let lastArgs: A | undefined
  /** Identifies the latest call: the answer of an older one is ignored. */
  let current = 0
  let slowTimer: ReturnType<typeof setTimeout> | undefined

  async function execute(args: A): Promise<boolean> {
    const call = ++current
    lastArgs = args
    attempts.value++
    state.value = 'loading'
    clearTimeout(slowTimer)
    slow.value = false
    slowTimer = setTimeout(() => (slow.value = true), slowAfter)

    let result: T | undefined
    let failure: unknown
    let ok = true
    try {
      result = await action(...args)
    } catch (thrown) {
      ok = false
      failure = thrown
    }
    if (call !== current) return ok

    clearTimeout(slowTimer)
    slow.value = false
    if (ok) {
      data.value = result
      error.value = undefined
      state.value = 'success'
    } else {
      error.value = failure
      state.value = 'error'
    }
    return ok
  }

  /** Starts the request. Resolves to whether it worked; it never rejects. */
  function run(...args: A): Promise<boolean> {
    attempts.value = 0
    return execute(args)
  }

  /** Tries the last request again, with the same arguments. */
  function retry(): Promise<boolean> {
    return lastArgs ? execute(lastArgs) : Promise.resolve(false)
  }

  if (getCurrentScope()) onScopeDispose(() => clearTimeout(slowTimer))

  return { state, attempts, data, error, slow, run, retry }
}

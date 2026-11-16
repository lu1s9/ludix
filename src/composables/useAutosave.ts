// Saves what is being edited a moment after each change, and keeps trying
// when saving fails. The logic has no DOM in it (createAutosave) so it can be
// tested with fake timers; useAutosave adds the browser events around it.
import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * - `saving`: a change is waiting to be saved, or on its way.
 * - `retrying`: the last attempt failed; another one starts in `retryIn` seconds.
 * - `failed`: the announced retries ran out. It keeps trying in the background,
 *   and `retry()` or a new change tries again at once.
 * - `offline`: no connection; nothing is attempted until `resume()`.
 */
export type SaveStatus = 'saved' | 'saving' | 'retrying' | 'failed' | 'offline'

export interface AutosaveOptions<T> {
  /** The state to save right now. Undefined when there is nothing to save. */
  snapshot: () => T | undefined
  /** Saves to where the activity lives. Rejects when it could not. */
  save: (snapshot: T) => Promise<void>
  /** Keeps a copy in the browser before each `save`, so a failed one loses nothing. */
  keep?: (snapshot: T) => Promise<void>
  /** Whether `save` can be reached at all. Storage on the device always can. */
  isOnline?: () => boolean
  /** Quiet time after the last change before saving. */
  delay?: number
  /** Waits before each announced retry. */
  retryDelays?: readonly number[]
  /** Wait between the quiet retries that go on after the announced ones. */
  backgroundRetry?: number
}

export interface Autosave {
  status: Ref<SaveStatus>
  /** Seconds until the next automatic retry, while `status` is `retrying`. */
  retryIn: Ref<number>
  /** There are changes that have not reached where the activity lives. */
  unsynced: Ref<boolean>
  /** Call on every change. */
  changed(): void
  /** Tries again now, by hand. */
  retry(): void
  /** The connection is back: tries again now, with the retries starting over. */
  resume(): void
  /** Saves now what was waiting for the quiet time. */
  flush(): void
  /** Stops scheduling. A save already on its way still finishes. */
  dispose(): void
}

export const AUTOSAVE_DELAY_MS = 600
export const RETRY_DELAYS_MS = [2000, 5000, 15000] as const
export const BACKGROUND_RETRY_MS = 30_000

export function createAutosave<T>(options: AutosaveOptions<T>): Autosave {
  const {
    snapshot,
    save,
    keep,
    isOnline = () => true,
    delay = AUTOSAVE_DELAY_MS,
    retryDelays = RETRY_DELAYS_MS,
    backgroundRetry = BACKGROUND_RETRY_MS,
  } = options

  const status = ref<SaveStatus>('saved')
  const retryIn = ref(0)
  const unsynced = ref(false)

  /** Grows with every change: tells whether a finished save was of the latest state. */
  let version = 0
  /** Failed attempts in a row. */
  let failures = 0
  let running = false
  /** A save was asked for while another was on its way. */
  let queued = false
  let disposed = false
  let quietTimer: ReturnType<typeof setTimeout> | undefined
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  /** Counts down the seconds shown while `retrying`. */
  let countdown: ReturnType<typeof setInterval> | undefined
  /** The browser copies being written, one after another so the newest lands last. */
  let keeping: Promise<void> = Promise.resolve()

  function clearTimers() {
    clearTimeout(quietTimer)
    clearTimeout(retryTimer)
    clearInterval(countdown)
    quietTimer = undefined
    retryTimer = undefined
  }

  function changed() {
    if (disposed) return
    version++
    unsynced.value = true
    // Still offline: the notice stays as it is instead of blinking on every change.
    if (status.value !== 'offline' || isOnline()) status.value = 'saving'
    // A retry that was waiting would save this same state: the timer below replaces it.
    clearTimers()
    quietTimer = setTimeout(attempt, delay)
  }

  /**
   * `quiet`: a background retry. The "could not save" notice stays as it is
   * instead of flashing "saving" (and being read aloud again) on every try.
   */
  async function attempt(quiet = false) {
    clearTimers()
    // Always the state as it is now, never the one of the attempt that failed.
    const value = snapshot()
    if (value === undefined) return
    // The browser copy never waits for an upload: a save still on its way must
    // not leave newer changes only in this tab. It is a safety net, so failing
    // to write it does not stop the save.
    if (keep) keeping = keeping.then(() => keep(value)).catch(() => undefined)
    // One upload at a time: two on their way could arrive in the wrong order
    // and leave the older state stored.
    if (running) {
      queued = true
      return
    }
    running = true
    queued = false
    const saving = version
    if (!quiet && (status.value !== 'offline' || isOnline())) status.value = 'saving'

    let outcome: 'saved' | 'failed' | 'offline'
    try {
      await keeping
      if (isOnline()) {
        await save(value)
        outcome = 'saved'
      } else {
        outcome = 'offline'
      }
    } catch {
      outcome = isOnline() ? 'failed' : 'offline'
    }
    running = false

    if (outcome === 'saved') {
      failures = 0
      if (saving === version) {
        unsynced.value = false
        status.value = 'saved'
        return
      }
    } else if (outcome === 'failed') {
      failures++
    }

    // From here on something is still unsaved: this attempt failed, or it
    // saved a state that has changed since.
    if (queued || (outcome === 'saved' && !quietTimer)) {
      void attempt(quiet && outcome !== 'saved')
      return
    }
    // A newer change is waiting for its quiet time and will save by itself.
    if (quietTimer) return
    if (outcome === 'offline') {
      status.value = 'offline'
      return
    }
    const wait = retryDelays[failures - 1]
    if (disposed) {
      status.value = 'failed'
      return
    }
    if (wait === undefined) {
      // The browser does not always say when the connection is back (another
      // network may be up, or it never noticed the drop), so waiting for that
      // alone could leave the changes unsaved for good.
      status.value = 'failed'
      retryTimer = setTimeout(() => attempt(true), backgroundRetry)
      return
    }
    status.value = 'retrying'
    retryIn.value = Math.round(wait / 1000)
    countdown = setInterval(() => {
      if (retryIn.value > 1) retryIn.value--
    }, 1000)
    retryTimer = setTimeout(attempt, wait)
  }

  return {
    status,
    retryIn,
    unsynced,
    changed,
    retry() {
      if (unsynced.value) void attempt()
    },
    resume() {
      if (!unsynced.value) return
      failures = 0
      void attempt()
    },
    flush() {
      if (quietTimer) void attempt()
    },
    dispose() {
      disposed = true
      clearTimers()
    },
  }
}

/**
 * The autosave of a page: it also saves when the tab is hidden or the page is
 * left, tries again when the connection returns, and makes the browser ask
 * before closing a tab with unsaved changes.
 */
export function useAutosave<T>(options: AutosaveOptions<T>): Autosave {
  const autosave = createAutosave(options)

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') autosave.flush()
  }
  const onOnline = () => autosave.resume()
  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (!autosave.unsynced.value) return
    autosave.flush()
    // The browser shows its own question; the text cannot be chosen.
    event.preventDefault()
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('online', onOnline)
    window.addEventListener('beforeunload', onBeforeUnload)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('online', onOnline)
    window.removeEventListener('beforeunload', onBeforeUnload)
    autosave.flush()
    autosave.dispose()
  })

  return autosave
}

/** How long a request to the account may take before it counts as failed. */
export const REQUEST_TIMEOUT_MS = 30_000

type Fetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

/**
 * A `fetch` that gives up after `timeoutMs`. A server that accepts the
 * connection and then goes quiet would otherwise leave a screen loading for
 * ever, with no failure to show or retry. A signal passed by the caller keeps
 * working.
 */
export function withTimeout(fetcher: Fetch, timeoutMs = REQUEST_TIMEOUT_MS): Fetch {
  return async (input, init) => {
    const controller = new AbortController()
    const outer = init?.signal ?? undefined
    const stop = () => controller.abort(outer?.reason)
    if (outer?.aborted) stop()
    else outer?.addEventListener('abort', stop, { once: true })
    // Ends as an abort on purpose: the Supabase client repeats a read after any
    // other failure, and three more waits would hide the problem for minutes.
    const timer = setTimeout(
      () => controller.abort(new DOMException('The request timed out', 'AbortError')),
      timeoutMs,
    )
    try {
      return await fetcher(input, { ...init, signal: controller.signal })
    } finally {
      clearTimeout(timer)
      outer?.removeEventListener('abort', stop)
    }
  }
}

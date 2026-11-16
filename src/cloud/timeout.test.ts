import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withTimeout } from './timeout'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/** A fetch that never answers on its own, but stops when its signal aborts. */
function hangingFetch() {
  const signals: AbortSignal[] = []
  const fetcher = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
    const signal = init!.signal!
    signals.push(signal)
    return new Promise<Response>((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason))
    })
  })
  return { fetcher, signals }
}

describe('withTimeout', () => {
  it('passes an answer through untouched', async () => {
    const response = new Response('ok')
    const fetcher = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
      async () => response,
    )
    const limited = withTimeout(fetcher, 1000)

    expect(await limited('https://example.test/a', { method: 'POST' })).toBe(response)
    expect(fetcher.mock.calls[0]?.[0]).toBe('https://example.test/a')
    expect(fetcher.mock.calls[0]?.[1]?.method).toBe('POST')
  })

  it('stops a request that has not answered within the limit', async () => {
    const { fetcher, signals } = hangingFetch()
    const request = withTimeout(fetcher, 1000)('https://example.test/a')
    const outcome = request.catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(999)
    expect(signals[0]?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)

    expect(signals[0]?.aborted).toBe(true)
    // An abort, by name: the Supabase client repeats a read after any other
    // failure, which would multiply the wait instead of ending it.
    expect(await outcome).toMatchObject({ name: 'AbortError' })
  })

  it('still stops when the caller aborts first', async () => {
    const { fetcher, signals } = hangingFetch()
    const caller = new AbortController()
    const request = withTimeout(fetcher, 1000)('https://example.test/a', { signal: caller.signal })
    const outcome = request.catch((error: unknown) => error)

    caller.abort()
    await vi.advanceTimersByTimeAsync(0)

    expect(signals[0]?.aborted).toBe(true)
    expect(await outcome).toBeDefined()
  })

  it('does not leave a timer behind after an answer', async () => {
    const limited = withTimeout(async () => new Response('ok'), 1000)
    await limited('https://example.test/a')
    expect(vi.getTimerCount()).toBe(0)
  })
})

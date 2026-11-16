import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCountdown } from './useCountdown'
import { useRequest } from './useRequest'
import { createToasts } from './useToasts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useRequest', () => {
  it('goes from idle to loading to success and keeps the result', async () => {
    const request = useRequest(async (name: string) => `hello ${name}`)
    expect(request.state.value).toBe('idle')
    expect(request.attempts.value).toBe(0)

    const done = request.run('ana')
    expect(request.state.value).toBe('loading')
    expect(await done).toBe(true)
    expect(request.state.value).toBe('success')
    expect(request.data.value).toBe('hello ana')
    expect(request.attempts.value).toBe(1)
  })

  it('counts attempts and retries with the same arguments', async () => {
    let fail = true
    const action = vi.fn(async (id: string) => {
      if (fail) throw new Error('network')
      return id
    })
    const request = useRequest(action)

    expect(await request.run('x')).toBe(false)
    expect(request.state.value).toBe('error')
    expect(request.attempts.value).toBe(1)

    await request.retry()
    expect(request.state.value).toBe('error')
    expect(request.attempts.value).toBe(2)

    fail = false
    await request.retry()
    expect(request.state.value).toBe('success')
    expect(request.attempts.value).toBe(3)
    expect(action.mock.calls).toEqual([['x'], ['x'], ['x']])
    expect(request.data.value).toBe('x')
  })

  it('starts counting again on a new run', async () => {
    const request = useRequest(async () => {
      throw new Error('network')
    })
    await request.run()
    await request.retry()
    expect(request.attempts.value).toBe(2)
    await request.run()
    expect(request.attempts.value).toBe(1)
  })

  it('ignores the answer of a run that a newer one replaced', async () => {
    const resolvers: ((value: string) => void)[] = []
    const request = useRequest(() => new Promise<string>((resolve) => resolvers.push(resolve)))
    const first = request.run()
    const second = request.run()
    resolvers[1]('new')
    await second
    resolvers[0]('old')
    await first
    expect(request.data.value).toBe('new')
    expect(request.state.value).toBe('success')
  })

  it('reports a slow wait only after 300 ms', async () => {
    let finish = () => {}
    const request = useRequest(() => new Promise<void>((resolve) => (finish = resolve)))
    const done = request.run()
    await vi.advanceTimersByTimeAsync(299)
    expect(request.slow.value).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(request.slow.value).toBe(true)
    finish()
    await done
    expect(request.slow.value).toBe(false)
  })

  it('never reports a quick answer as slow', async () => {
    const request = useRequest(async () => 1)
    await request.run()
    await vi.advanceTimersByTimeAsync(1000)
    expect(request.slow.value).toBe(false)
  })
})

describe('toasts', () => {
  it('removes a success after 4 s', async () => {
    const toasts = createToasts()
    toasts.success('Copied')
    expect(toasts.items.value.map((item) => [item.kind, item.message])).toEqual([
      ['success', 'Copied'],
    ])
    await vi.advanceTimersByTimeAsync(3999)
    expect(toasts.items.value).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(toasts.items.value).toHaveLength(0)
  })

  it('keeps an error until it is closed', async () => {
    const toasts = createToasts()
    const id = toasts.error('Failed')
    await vi.advanceTimersByTimeAsync(600_000)
    expect(toasts.items.value).toHaveLength(1)
    toasts.dismiss(id)
    expect(toasts.items.value).toHaveLength(0)
  })

  it('removes an error when its retry is used', () => {
    const toasts = createToasts()
    const retry = vi.fn()
    toasts.error('Failed', retry)
    toasts.items.value[0].retry?.()
    expect(retry).toHaveBeenCalledOnce()
    expect(toasts.items.value).toHaveLength(0)
  })
})

describe('countdown', () => {
  it('counts the seconds down to zero and stops', async () => {
    const countdown = createCountdown()
    expect(countdown.seconds.value).toBe(0)
    countdown.start(60)
    expect(countdown.seconds.value).toBe(60)
    await vi.advanceTimersByTimeAsync(1000)
    expect(countdown.seconds.value).toBe(59)
    await vi.advanceTimersByTimeAsync(59_000)
    expect(countdown.seconds.value).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAutosave } from './useAutosave'

/** A save function whose calls are settled by hand, in any order. */
function manualSave() {
  const calls: { snapshot: string; resolve: () => void; reject: () => void }[] = []
  const save = vi.fn(
    (snapshot: string) =>
      new Promise<void>((resolve, reject) => {
        calls.push({ snapshot, resolve, reject: () => reject(new Error('network')) })
      }),
  )
  return { save, calls }
}

/** Lets settled promises run their continuations without moving the clock. */
const settle = () => vi.advanceTimersByTimeAsync(0)

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('autosave', () => {
  it('saves the latest state once, a moment after the last change', async () => {
    let text = 'a'
    const save = vi.fn(async (): Promise<void> => {})
    const autosave = createAutosave({ snapshot: () => text, save, delay: 600 })

    autosave.changed()
    text = 'ab'
    await vi.advanceTimersByTimeAsync(300)
    autosave.changed()
    expect(autosave.status.value).toBe('saving')
    expect(autosave.unsynced.value).toBe(true)
    await vi.advanceTimersByTimeAsync(600)

    expect(save.mock.calls).toEqual([['ab']])
    expect(autosave.status.value).toBe('saved')
    expect(autosave.unsynced.value).toBe(false)
  })

  it('retries alone after 2 s, 5 s and 15 s, then quietly every 30 s', async () => {
    const save = vi.fn(async (): Promise<void> => {
      throw new Error('network')
    })
    const autosave = createAutosave({ snapshot: () => 'a', save, delay: 600 })

    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    expect(save).toHaveBeenCalledTimes(1)
    expect(autosave.status.value).toBe('retrying')
    expect(autosave.retryIn.value).toBe(2)

    // The seconds shown count down.
    await vi.advanceTimersByTimeAsync(1000)
    expect(autosave.retryIn.value).toBe(1)
    await vi.advanceTimersByTimeAsync(999)
    expect(save).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledTimes(2)
    expect(autosave.retryIn.value).toBe(5)

    await vi.advanceTimersByTimeAsync(5000)
    expect(save).toHaveBeenCalledTimes(3)
    expect(autosave.retryIn.value).toBe(15)

    await vi.advanceTimersByTimeAsync(15000)
    expect(save).toHaveBeenCalledTimes(4)
    expect(autosave.status.value).toBe('failed')
    expect(autosave.unsynced.value).toBe(true)

    // It keeps trying in the background, without the notice changing: the
    // browser does not always tell when the connection is back.
    const seen: string[] = []
    save.mockImplementation(async () => {
      seen.push(autosave.status.value)
      throw new Error('network')
    })
    await vi.advanceTimersByTimeAsync(29_999)
    expect(save).toHaveBeenCalledTimes(4)
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledTimes(5)
    await vi.advanceTimersByTimeAsync(30_000)
    expect(save).toHaveBeenCalledTimes(6)
    expect(seen).toEqual(['failed', 'failed'])
    expect(autosave.status.value).toBe('failed')

    save.mockImplementation(async () => {})
    await vi.advanceTimersByTimeAsync(30_000)
    expect(save).toHaveBeenCalledTimes(7)
    expect(autosave.status.value).toBe('saved')
    expect(autosave.unsynced.value).toBe(false)
    await vi.advanceTimersByTimeAsync(600_000)
    expect(save).toHaveBeenCalledTimes(7)
  })

  it('saves at once when retried by hand, showing that it is saving', async () => {
    const save = vi.fn(async (): Promise<void> => {
      throw new Error('network')
    })
    const autosave = createAutosave({ snapshot: () => 'a', save, delay: 0, retryDelays: [] })
    autosave.changed()
    await settle()
    expect(autosave.status.value).toBe('failed')

    const seen: string[] = []
    save.mockImplementation(async () => {
      seen.push(autosave.status.value)
    })
    autosave.retry()
    await settle()
    expect(seen).toEqual(['saving'])
    expect(autosave.status.value).toBe('saved')
  })

  it('stays failed when the retry by hand fails too', async () => {
    const save = vi.fn(async (): Promise<void> => {
      throw new Error('network')
    })
    const autosave = createAutosave({ snapshot: () => 'a', save, delay: 0, retryDelays: [10] })
    autosave.changed()
    await vi.advanceTimersByTimeAsync(10)
    expect(autosave.status.value).toBe('failed')

    autosave.retry()
    await settle()
    expect(autosave.status.value).toBe('failed')
    expect(save).toHaveBeenCalledTimes(3)
  })

  it('starts the schedule again after a save that worked', async () => {
    let fail = true
    const save = vi.fn(async (): Promise<void> => {
      if (fail) throw new Error('network')
    })
    const autosave = createAutosave({ snapshot: () => 'a', save, delay: 0 })
    autosave.changed()
    await settle()
    fail = false
    await vi.advanceTimersByTimeAsync(2000)
    expect(autosave.status.value).toBe('saved')

    fail = true
    autosave.changed()
    await settle()
    expect(autosave.status.value).toBe('retrying')
    expect(autosave.retryIn.value).toBe(2)
  })

  it('uploads only the newest state when a change arrives during a retry wait', async () => {
    let text = 'old'
    let fail = true
    const save = vi.fn(async (): Promise<void> => {
      if (fail) throw new Error('network')
    })
    const autosave = createAutosave({ snapshot: () => text, save, delay: 600 })

    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    expect(autosave.status.value).toBe('retrying')

    text = 'new'
    fail = false
    autosave.changed()
    expect(autosave.status.value).toBe('saving')
    await vi.advanceTimersByTimeAsync(600)
    expect(save.mock.calls).toEqual([['old'], ['new']])
    expect(autosave.status.value).toBe('saved')

    // The retry that was waiting for "old" never runs.
    await vi.advanceTimersByTimeAsync(60_000)
    expect(save).toHaveBeenCalledTimes(2)
  })

  it('does not report "saved" when an older attempt succeeds after a newer change', async () => {
    let text = 'old'
    const { save, calls } = manualSave()
    const autosave = createAutosave({ snapshot: () => text, save, delay: 600 })

    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    expect(calls.map((call) => call.snapshot)).toEqual(['old'])

    text = 'new'
    autosave.changed()
    calls[0].resolve()
    await settle()
    expect(autosave.status.value).toBe('saving')
    expect(autosave.unsynced.value).toBe(true)

    await vi.advanceTimersByTimeAsync(600)
    expect(calls.map((call) => call.snapshot)).toEqual(['old', 'new'])
    calls[1].resolve()
    await settle()
    expect(autosave.status.value).toBe('saved')
    expect(autosave.unsynced.value).toBe(false)
  })

  it('never runs two saves at once: the newer one waits for the older to end', async () => {
    let text = 'old'
    const { save, calls } = manualSave()
    const autosave = createAutosave({ snapshot: () => text, save, delay: 600 })

    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    text = 'new'
    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    // The first upload is still on its way: the second has not started.
    expect(calls).toHaveLength(1)

    calls[0].reject()
    await settle()
    expect(calls.map((call) => call.snapshot)).toEqual(['old', 'new'])
    expect(autosave.status.value).toBe('saving')
    calls[1].resolve()
    await settle()
    expect(autosave.status.value).toBe('saved')
  })

  it('keeps a browser copy before each upload, also when the upload fails', async () => {
    const order: string[] = []
    const autosave = createAutosave({
      snapshot: () => 'a',
      keep: async (snapshot) => void order.push(`keep ${snapshot}`),
      save: async (snapshot) => {
        order.push(`save ${snapshot}`)
        throw new Error('network')
      },
      delay: 0,
    })
    autosave.changed()
    await settle()
    expect(order).toEqual(['keep a', 'save a'])
    expect(autosave.status.value).toBe('retrying')
  })

  it('keeps every change in the browser while an upload is still on its way', async () => {
    let text = '1'
    const kept: string[] = []
    const { save, calls } = manualSave()
    const autosave = createAutosave({
      snapshot: () => text,
      keep: async (snapshot) => void kept.push(snapshot),
      save,
      delay: 600,
    })

    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    // The upload of "1" never answers; the person keeps writing.
    text = '2'
    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    text = '3'
    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)

    expect(kept).toEqual(['1', '2', '3'])
    expect(calls.map((call) => call.snapshot)).toEqual(['1'])
    expect(autosave.unsynced.value).toBe(true)
  })

  it('writes the browser copies in order, even when an older write is slow', async () => {
    let text = '1'
    const stored: string[] = []
    const finish: (() => void)[] = []
    const { save } = manualSave()
    const autosave = createAutosave({
      snapshot: () => text,
      // Each write lands only when the test lets it.
      keep: (snapshot) =>
        new Promise<void>((resolve) =>
          finish.push(() => {
            stored.push(snapshot)
            resolve()
          }),
        ),
      save,
      delay: 0,
    })

    autosave.changed()
    await settle()
    text = '2'
    autosave.changed()
    await settle()
    // The write of "2" has not started: it waits for the one of "1".
    expect(finish).toHaveLength(1)
    finish[0]()
    await settle()
    expect(finish).toHaveLength(2)
    finish[1]()
    await settle()
    expect(stored).toEqual(['1', '2'])
  })

  it('keeps the newest state when flushed with an upload on its way', async () => {
    let text = 'old'
    const kept: string[] = []
    const { save } = manualSave()
    const autosave = createAutosave({
      snapshot: () => text,
      keep: async (snapshot) => void kept.push(snapshot),
      save,
      delay: 600,
    })
    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)

    text = 'new'
    autosave.changed()
    autosave.flush()
    autosave.dispose()
    await settle()
    expect(kept).toEqual(['old', 'new'])
  })

  it('makes no attempt while offline, and uploads by itself once back online', async () => {
    let online = false
    const kept: string[] = []
    const save = vi.fn(async (): Promise<void> => {})
    const autosave = createAutosave({
      snapshot: () => 'a',
      keep: async (snapshot) => void kept.push(snapshot),
      save,
      isOnline: () => online,
      delay: 600,
    })

    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    expect(kept).toEqual(['a'])
    expect(autosave.status.value).toBe('offline')
    expect(autosave.unsynced.value).toBe(true)

    await vi.advanceTimersByTimeAsync(600_000)
    expect(save).not.toHaveBeenCalled()

    online = true
    autosave.resume()
    await settle()
    expect(save.mock.calls).toEqual([['a']])
    expect(autosave.status.value).toBe('saved')
    expect(autosave.unsynced.value).toBe(false)
  })

  it('keeps saying "offline" while changes keep coming without a connection', async () => {
    const kept: string[] = []
    let text = 'a'
    const autosave = createAutosave({
      snapshot: () => text,
      keep: async (snapshot) => void kept.push(snapshot),
      save: async () => {},
      isOnline: () => false,
      delay: 600,
    })
    autosave.changed()
    await vi.advanceTimersByTimeAsync(600)
    text = 'ab'
    autosave.changed()
    expect(autosave.status.value).toBe('offline')
    await vi.advanceTimersByTimeAsync(600)
    expect(autosave.status.value).toBe('offline')
    expect(kept).toEqual(['a', 'ab'])
  })

  it('waits for the connection instead of counting retries when it drops mid-save', async () => {
    let online = true
    const save = vi.fn(async (): Promise<void> => {
      online = false
      throw new Error('network')
    })
    const autosave = createAutosave({ snapshot: () => 'a', save, isOnline: () => online, delay: 0 })
    autosave.changed()
    await settle()
    expect(autosave.status.value).toBe('offline')
    await vi.advanceTimersByTimeAsync(600_000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('does nothing on resume when everything is saved', async () => {
    const save = vi.fn(async (): Promise<void> => {})
    const autosave = createAutosave({ snapshot: () => 'a', save, delay: 0 })
    autosave.resume()
    await settle()
    expect(save).not.toHaveBeenCalled()
  })

  it('saves at once when flushed, and schedules nothing after being disposed', async () => {
    const save = vi.fn(async (): Promise<void> => {
      throw new Error('network')
    })
    const autosave = createAutosave({ snapshot: () => 'a', save, delay: 600 })
    autosave.changed()
    autosave.flush()
    autosave.dispose()
    await settle()
    expect(save).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(600_000)
    expect(save).toHaveBeenCalledTimes(1)
  })
})

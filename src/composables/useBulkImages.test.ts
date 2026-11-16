import { describe, expect, it, vi } from 'vitest'
import { createBulkImages } from './useBulkImages'

interface Pair {
  id: string
  image?: string
  text: string
}

/** A list of pairs with a limit, as an editor would give it. */
function target(pairs: Pair[], max = 12) {
  let next = 1
  return {
    list: () => pairs,
    isBlank: (pair: Pair) => !pair.image && !pair.text,
    max,
    create: (image: string, text: string): Pair => ({ id: `new-${next++}`, image, text }),
  }
}

/** An "adjust" whose calls are settled by hand. */
function manualAdjust() {
  const calls: { name: string; resolve: () => void; reject: () => void }[] = []
  const adjust = vi.fn(
    (file: { name: string }) =>
      new Promise<string>((resolve, reject) => {
        calls.push({
          name: file.name,
          resolve: () => resolve(`data:${file.name}`),
          reject: () => reject(new Error('unreadable')),
        })
      }),
  )
  return { adjust, calls }
}

/** Lets settled promises run their continuations. */
const settle = () => new Promise((resolve) => setTimeout(resolve))

const files = (...names: string[]) => names.map((name) => ({ name }))
const instant = async (file: { name: string }) => `data:${file.name}`
const stem = (file: { name: string }) => file.name.replace(/\..*$/, '')

describe('bulk images queue', () => {
  it('adjusts one file at a time, in the order of their names', async () => {
    const pairs: Pair[] = [{ id: 'a', text: 'kept' }]
    const { adjust, calls } = manualAdjust()
    const bulk = createBulkImages(target(pairs), adjust)

    bulk.enqueue(files('img10.jpg', 'img2.jpg', 'img1.jpg'), stem)
    await settle()

    expect(bulk.running.value).toBe(true)
    expect(calls.map((call) => call.name)).toEqual(['img1.jpg'])
    expect(bulk.files.value.map((file) => file.status)).toEqual(['adjusting', 'waiting', 'waiting'])

    calls[0].resolve()
    await settle()
    expect(calls.map((call) => call.name)).toEqual(['img1.jpg', 'img2.jpg'])
    expect(pairs.map((pair) => pair.text)).toEqual(['kept', 'img1'])

    calls[1].resolve()
    await settle()
    calls[2].resolve()
    await settle()

    expect(bulk.running.value).toBe(false)
    expect(pairs).toEqual([
      { id: 'a', text: 'kept' },
      { id: 'new-1', image: 'data:img1.jpg', text: 'img1' },
      { id: 'new-2', image: 'data:img2.jpg', text: 'img2' },
      { id: 'new-3', image: 'data:img10.jpg', text: 'img10' },
    ])
    expect(bulk.addedIds.value).toEqual(['new-1', 'new-2', 'new-3'])
    expect(bulk.files.value.map((file) => file.status)).toEqual(['added', 'added', 'added'])
  })

  it('reports a file that cannot be read by name and goes on with the rest', async () => {
    const pairs: Pair[] = [{ id: 'a', text: 'kept' }]
    const adjust = async (file: { name: string }) => {
      if (file.name === 'b.heic') throw new Error('unreadable')
      return `data:${file.name}`
    }
    const bulk = createBulkImages(target(pairs), adjust)

    bulk.enqueue(files('a.jpg', 'b.heic', 'c.jpg'), stem)
    await settle()

    expect(bulk.running.value).toBe(false)
    expect(bulk.files.value).toEqual([
      { name: 'a.jpg', status: 'added' },
      { name: 'b.heic', status: 'unreadable' },
      { name: 'c.jpg', status: 'added' },
    ])
    expect(pairs.map((pair) => pair.text)).toEqual(['kept', 'a', 'c'])
  })

  it('adds up to the limit and says which files did not fit, without adjusting them', async () => {
    const pairs: Pair[] = [
      { id: 'a', text: 'one' },
      { id: 'b', text: 'two' },
    ]
    const adjust = vi.fn(instant)
    const bulk = createBulkImages(target(pairs, 4), adjust)

    bulk.enqueue(files('1.jpg', '2.jpg', '3.jpg', '4.jpg'), stem)
    await settle()

    expect(pairs.map((pair) => pair.text)).toEqual(['one', 'two', '1', '2'])
    expect(bulk.files.value.map((file) => file.status)).toEqual([
      'added',
      'added',
      'limit',
      'limit',
    ])
    expect(adjust).toHaveBeenCalledTimes(2)
  })

  it('gives the place of an unreadable file to the next one', async () => {
    const pairs: Pair[] = [{ id: 'a', text: 'one' }]
    const adjust = async (file: { name: string }) => {
      if (file.name === '1.heic') throw new Error('unreadable')
      return `data:${file.name}`
    }
    const bulk = createBulkImages(target(pairs, 2), adjust)

    bulk.enqueue(files('1.heic', '2.jpg', '3.jpg'), stem)
    await settle()

    expect(pairs.map((pair) => pair.text)).toEqual(['one', '2'])
    expect(bulk.files.value.map((file) => file.status)).toEqual(['unreadable', 'added', 'limit'])
  })

  it('replaces the pairs nobody started, once the first image is ready', async () => {
    const pairs: Pair[] = [
      { id: 'blank-1', text: '' },
      { id: 'a', text: 'kept' },
      { id: 'blank-2', text: '' },
    ]
    const { adjust, calls } = manualAdjust()
    const bulk = createBulkImages(target(pairs, 3), adjust)

    bulk.enqueue(files('1.jpg', '2.jpg', '3.jpg'), stem)
    await settle()
    // Nothing is taken away before there is something to put in its place.
    expect(pairs).toHaveLength(3)

    calls[0].resolve()
    await settle()
    expect(pairs.map((pair) => pair.text)).toEqual(['kept', '1'])

    calls[1].resolve()
    await settle()
    expect(pairs.map((pair) => pair.text)).toEqual(['kept', '1', '2'])
    expect(bulk.files.value.map((file) => file.status)).toEqual(['added', 'added', 'limit'])
  })

  it('keeps the blank pairs when no file could be read', async () => {
    const pairs: Pair[] = [
      { id: 'blank-1', text: '' },
      { id: 'blank-2', text: '' },
    ]
    const bulk = createBulkImages(target(pairs), async () => {
      throw new Error('unreadable')
    })

    bulk.enqueue(files('1.heic'), stem)
    await settle()

    expect(pairs.map((pair) => pair.id)).toEqual(['blank-1', 'blank-2'])
  })

  it('appends to the list as it is when each image is ready, keeping what was edited meanwhile', async () => {
    const pairs: Pair[] = [{ id: 'a', text: 'one' }]
    const { adjust, calls } = manualAdjust()
    const bulk = createBulkImages(target(pairs, 4), adjust)

    bulk.enqueue(files('1.jpg', '2.jpg', '3.jpg'), stem)
    await settle()
    calls[0].resolve()
    await settle()

    // Meanwhile: a text is changed, a pair is added by hand and left blank, another is written.
    pairs[0].text = 'edited'
    pairs.push({ id: 'hand-blank', text: '' }, { id: 'hand', text: 'by hand' })

    calls[1].resolve()
    await settle()

    // The pair added by hand filled the room: the last file does not fit any more.
    expect(pairs.map((pair) => pair.text)).toEqual(['edited', '1', '', 'by hand'])
    expect(bulk.files.value.map((file) => file.status)).toEqual(['added', 'limit', 'limit'])
    expect(adjust).toHaveBeenCalledTimes(2)
  })

  it('writes nothing after it is cancelled', async () => {
    const pairs: Pair[] = [{ id: 'a', text: 'one' }]
    const { adjust, calls } = manualAdjust()
    const bulk = createBulkImages(target(pairs), adjust)

    bulk.enqueue(files('1.jpg', '2.jpg'), stem)
    await settle()
    bulk.cancel()
    calls[0].resolve()
    await settle()

    expect(pairs).toEqual([{ id: 'a', text: 'one' }])
    expect(adjust).toHaveBeenCalledTimes(1)
    expect(bulk.running.value).toBe(false)

    bulk.enqueue(files('3.jpg'), stem)
    await settle()
    expect(adjust).toHaveBeenCalledTimes(1)
  })

  it('does not throw when cancelled while a file that cannot be read is being adjusted', async () => {
    const pairs: Pair[] = []
    const { adjust, calls } = manualAdjust()
    const bulk = createBulkImages(target(pairs), adjust)

    bulk.enqueue(files('1.heic'), stem)
    await settle()
    bulk.cancel()
    calls[0].reject()
    await settle()

    expect(pairs).toEqual([])
  })

  it('queues files chosen while others are being adjusted, after them', async () => {
    const pairs: Pair[] = []
    const { adjust, calls } = manualAdjust()
    const bulk = createBulkImages(target(pairs), adjust)

    bulk.enqueue(files('m.jpg', 'z.jpg'), stem)
    await settle()
    bulk.enqueue(files('a.jpg'), stem)
    expect(bulk.files.value.map((file) => file.name)).toEqual(['m.jpg', 'z.jpg', 'a.jpg'])

    for (let index = 0; index < 3; index++) {
      calls[index].resolve()
      await settle()
    }

    expect(pairs.map((pair) => pair.text)).toEqual(['m', 'z', 'a'])
    expect(bulk.addedIds.value).toHaveLength(3)
    expect(bulk.running.value).toBe(false)
  })

  it('starts the report again with the next files, and forgets it when cleared', async () => {
    const pairs: Pair[] = []
    const bulk = createBulkImages(target(pairs), instant)

    bulk.enqueue(files('1.jpg'), stem)
    await settle()
    bulk.enqueue(files('2.jpg'), stem)
    await settle()

    expect(bulk.files.value).toEqual([{ name: '2.jpg', status: 'added' }])
    expect(bulk.addedIds.value).toEqual(['new-2'])

    bulk.clear()
    expect(bulk.files.value).toEqual([])
    expect(bulk.addedIds.value).toEqual([])
    expect(pairs).toHaveLength(2)
  })

  it('uses the text given for each file', async () => {
    const pairs: Pair[] = []
    const bulk = createBulkImages(target(pairs), instant)

    bulk.enqueue(files('vaca.jpg'), () => '')
    await settle()

    expect(pairs).toEqual([{ id: 'new-1', image: 'data:vaca.jpg', text: '' }])
  })
})

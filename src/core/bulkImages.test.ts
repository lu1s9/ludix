import { describe, expect, it } from 'vitest'
import { bulkRoom, sortByFileName, summarizeBulk, textFromFileName } from './bulkImages'

describe('textFromFileName', () => {
  it('drops the extension', () => {
    expect(textFromFileName('vaca.jpg')).toBe('vaca')
    expect(textFromFileName('vaca.JPEG')).toBe('vaca')
  })

  it('turns hyphens and underscores into spaces', () => {
    expect(textFromFileName('oso-polar.png')).toBe('oso polar')
    expect(textFromFileName('oso_polar.png')).toBe('oso polar')
    expect(textFromFileName('__oso--polar_ .png')).toBe('oso polar')
  })

  it('drops only the last of several dots', () => {
    expect(textFromFileName('foto.final.v2.jpg')).toBe('foto.final.v2')
  })

  it('keeps accents, however the file system wrote them', () => {
    expect(textFromFileName('ñandú.webp')).toBe('ñandú')
    // macOS stores "ú" as "u" plus a combining accent.
    expect(textFromFileName('ñandú.webp')).toBe('ñandú')
  })

  it('keeps a name without extension', () => {
    expect(textFromFileName('vaca')).toBe('vaca')
  })

  it('gives no text when nothing is left', () => {
    expect(textFromFileName('.jpg')).toBe('')
    expect(textFromFileName('___.png')).toBe('')
    expect(textFromFileName('')).toBe('')
  })
})

describe('sortByFileName', () => {
  const names = (list: { name: string }[]) => list.map((file) => file.name)
  const files = (...list: string[]) => list.map((name) => ({ name }))

  it('orders by name, numbers by their value', () => {
    expect(names(sortByFileName(files('img10.jpg', 'img2.jpg', 'img1.jpg')))).toEqual([
      'img1.jpg',
      'img2.jpg',
      'img10.jpg',
    ])
  })

  it('ignores case and accents when ordering', () => {
    expect(names(sortByFileName(files('Vaca.jpg', 'árbol.jpg', 'burro.jpg')))).toEqual([
      'árbol.jpg',
      'burro.jpg',
      'Vaca.jpg',
    ])
  })

  it('keeps files of the same name in the order they came, and the given list as it was', () => {
    const first = { name: 'image.png', n: 1 }
    const second = { name: 'image.png', n: 2 }
    const given = [first, second, { name: 'a.png', n: 3 }]
    const sorted = sortByFileName(given)
    expect(sorted.map((file) => file.n)).toEqual([3, 1, 2])
    expect(given.map((file) => file.n)).toEqual([1, 2, 3])
  })
})

describe('bulkRoom', () => {
  const blank = (item: string) => item === ''

  it('counts what fits under the limit', () => {
    expect(bulkRoom(['a', 'b'], blank, 12, true)).toBe(10)
    expect(bulkRoom(['a', 'b', 'c'], blank, 3, true)).toBe(0)
  })

  it('counts the room of items nobody started, while they are still to be replaced', () => {
    expect(bulkRoom(['', 'a', ''], blank, 12, true)).toBe(11)
    expect(bulkRoom(['', 'a', ''], blank, 12, false)).toBe(9)
  })

  it('is never negative for a list already over the limit', () => {
    expect(bulkRoom(['a', 'b', 'c'], blank, 2, true)).toBe(0)
  })
})

describe('summarizeBulk', () => {
  it('counts what was added and lists what was left out, with the reason, in order', () => {
    expect(
      summarizeBulk([
        { name: 'a.jpg', status: 'added' },
        { name: 'b.heic', status: 'unreadable' },
        { name: 'c.jpg', status: 'added' },
        { name: 'd.jpg', status: 'limit' },
      ]),
    ).toEqual({
      added: 2,
      total: 4,
      leftOut: [
        { name: 'b.heic', reason: 'unreadable' },
        { name: 'd.jpg', reason: 'limit' },
      ],
      overLimit: true,
    })
  })

  it('does not blame the limit when every file left out was unreadable', () => {
    expect(
      summarizeBulk([
        { name: 'a.jpg', status: 'added' },
        { name: 'b.heic', status: 'unreadable' },
      ]).overLimit,
    ).toBe(false)
  })

  it('leaves out of the count the files still to be adjusted', () => {
    expect(
      summarizeBulk([
        { name: 'a.jpg', status: 'added' },
        { name: 'b.jpg', status: 'adjusting' },
        { name: 'c.jpg', status: 'waiting' },
      ]),
    ).toEqual({ added: 1, total: 3, leftOut: [], overLimit: false })
  })
})

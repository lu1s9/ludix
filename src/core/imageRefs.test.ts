import { describe, expect, it } from 'vitest'
import { collectImages, isDataImage, isRemoteImage, keepImages, mapImages } from './imageRefs'

const upper = async (image: string) => image.toUpperCase()

describe('mapImages', () => {
  it('replaces image properties at any depth', async () => {
    const input = {
      questions: [{ id: 'q1', image: 'a' }],
      pairs: [{ first: { text: { es: 'x' }, image: 'b' }, second: { text: {} } }],
    }
    expect(await mapImages(input, upper)).toEqual({
      questions: [{ id: 'q1', image: 'A' }],
      pairs: [{ first: { text: { es: 'x' }, image: 'B' }, second: { text: {} } }],
    })
  })

  it('leaves every other string alone, even if it looks like an image', async () => {
    const input = { title: 'data:image/png;base64,AAAA', text: { es: 'https://example.org/a.jpg' } }
    expect(await mapImages(input, upper)).toEqual(input)
  })

  it('keeps numbers, booleans, nulls and missing images as they are', async () => {
    const input = { size: 10, shuffle: false, nothing: null, image: undefined }
    expect(await mapImages(input, upper)).toEqual(input)
  })

  it('does not modify the original', async () => {
    const input = { items: [{ image: 'a' }] }
    await mapImages(input, upper)
    expect(input).toEqual({ items: [{ image: 'a' }] })
  })

  it('converts a repeated image only once', async () => {
    const calls: string[] = []
    const result = await mapImages(
      { items: [{ image: 'a' }, { image: 'a' }, { image: 'b' }] },
      async (image) => {
        calls.push(image)
        return `${image}!`
      },
    )
    expect(calls.sort()).toEqual(['a', 'b'])
    expect(result).toEqual({ items: [{ image: 'a!' }, { image: 'a!' }, { image: 'b!' }] })
  })

  it('rewrites the image and leaves its description untouched', async () => {
    const imageAlt = { es: 'data:image/png;base64,aaaa', en: 'a' }
    const input = {
      pairs: [{ first: { text: {}, image: 'a', imageAlt }, second: { text: {}, imageAlt } }],
    }
    expect(await mapImages(input, upper)).toEqual({
      pairs: [{ first: { text: {}, image: 'A', imageAlt }, second: { text: {}, imageAlt } }],
    })
  })

  it('rejects when a conversion fails, instead of dropping the image', async () => {
    await expect(
      mapImages({ image: 'a' }, async () => {
        throw new Error('upload failed')
      }),
    ).rejects.toThrow('upload failed')
  })
})

describe('image kinds', () => {
  it('tells data URIs and remote URLs apart and rejects SVG data URIs', () => {
    expect(isDataImage('data:image/jpeg;base64,AAAA')).toBe(true)
    expect(isDataImage('data:image/png;base64,AAAA')).toBe(true)
    expect(isDataImage('data:image/webp;base64,AAAA')).toBe(true)
    expect(isDataImage('data:image/gif;base64,AAAA')).toBe(true)
    expect(isDataImage('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isDataImage('data:image/svg+xml,<svg/>')).toBe(false)
    expect(isDataImage('https://example.org/a.jpg')).toBe(false)
    expect(isRemoteImage('https://example.org/a.jpg')).toBe(true)
    expect(isRemoteImage('data:image/jpeg;base64,AAAA')).toBe(false)
  })
})

describe('keepImages', () => {
  it('empties the images that are not accepted and keeps the rest', () => {
    const input = {
      title: 'https://example.org/not-an-image-property',
      items: [
        { image: 'data:image/jpeg;base64,AAAA' },
        { image: 'https://example.org/a.jpg' },
        { text: 'x' },
      ],
    }
    expect(keepImages(input, isDataImage)).toEqual({
      title: 'https://example.org/not-an-image-property',
      items: [{ image: 'data:image/jpeg;base64,AAAA' }, { image: '' }, { text: 'x' }],
    })
    expect(input.items[1].image).toBe('https://example.org/a.jpg')
  })

  it('keeps the description of every image, kept or emptied', () => {
    const imageAlt = { es: 'https://example.org/a.jpg', en: 'A dog' }
    const input = {
      items: [
        { image: 'data:image/jpeg;base64,AAAA', imageAlt },
        { image: 'https://example.org/a.jpg', imageAlt },
      ],
    }
    expect(keepImages(input, isDataImage)).toEqual({
      items: [
        { image: 'data:image/jpeg;base64,AAAA', imageAlt },
        { image: '', imageAlt },
      ],
    })
  })
})

describe('collectImages', () => {
  it('collects unique non-empty image strings at any depth', () => {
    const input = {
      title: 'https://example.org/not-an-image.jpg',
      items: [
        { image: 'https://example.org/1.jpg' },
        { image: '' },
        { nested: { image: 'https://example.org/1.jpg' } },
        { nested: { image: 'https://example.org/2.jpg' } },
      ],
    }
    expect(collectImages(input)).toEqual(['https://example.org/1.jpg', 'https://example.org/2.jpg'])
  })
})

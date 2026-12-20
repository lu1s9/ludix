import { describe, expect, it } from 'vitest'
import { fitWithin, isJpegBytes, isValidJpegBlob } from './images'

describe('fitWithin', () => {
  it('scales a landscape image down to the maximum side', () => {
    expect(fitWithin(4000, 3000, 1000)).toEqual({ width: 1000, height: 750 })
  })

  it('scales a portrait image down to the maximum side', () => {
    expect(fitWithin(3000, 4000, 1000)).toEqual({ width: 750, height: 1000 })
  })

  it('leaves images that already fit untouched', () => {
    expect(fitWithin(800, 600, 1000)).toEqual({ width: 800, height: 600 })
  })

  it('never returns a side smaller than one pixel', () => {
    expect(fitWithin(10000, 1, 100)).toEqual({ width: 100, height: 1 })
  })
})

describe('JPEG magic bytes validation', () => {
  it('accepts valid JPEG SOI + marker bytes', () => {
    expect(isJpegBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true)
    expect(isJpegBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe1]))).toBe(true)
  })

  it('rejects non-JPEG headers (HTML, SVG, PNG, empty)', () => {
    expect(isJpegBytes(new Uint8Array([]))).toBe(false)
    expect(isJpegBytes(new Uint8Array([0xff, 0xd8]))).toBe(false)
    // PNG signature
    expect(isJpegBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(false)
    // "<svg"
    expect(isJpegBytes(new TextEncoder().encode('<svg/>'))).toBe(false)
  })

  it('validates Blob magic bytes regardless of declared MIME type', async () => {
    const valid = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00])], {
      type: 'image/jpeg',
    })
    const spoofed = new Blob(['<script>alert(1)</script>'], { type: 'image/jpeg' })
    expect(await isValidJpegBlob(valid)).toBe(true)
    expect(await isValidJpegBlob(spoofed)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { fitWithin } from './images'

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

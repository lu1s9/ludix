import { describe, expect, it } from 'vitest'
import { hasSeveralTags, splitTags } from './tagInput'

describe('splitTags', () => {
  it('splits pasted text on commas and line breaks', () => {
    expect(splitTags('sol, luna,marte\ntierra\r\ncometa')).toEqual([
      'sol',
      'luna',
      'marte',
      'tierra',
      'cometa',
    ])
  })

  it('trims each word and drops the empty ones', () => {
    expect(splitTags('  sol  ,, \n , luna ')).toEqual(['sol', 'luna'])
    expect(splitTags(' \n ')).toEqual([])
  })

  it('keeps a single word, spaces inside it included', () => {
    expect(splitTags('arco iris')).toEqual(['arco iris'])
  })
})

describe('hasSeveralTags', () => {
  it('tells pasted lists from a single word', () => {
    expect(hasSeveralTags('sol')).toBe(false)
    expect(hasSeveralTags('sol,luna')).toBe(true)
    expect(hasSeveralTags('sol\nluna')).toBe(true)
  })
})

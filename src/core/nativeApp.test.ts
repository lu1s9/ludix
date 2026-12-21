import { describe, expect, it } from 'vitest'
import { parseDeepLinkPath } from './nativeApp'

describe('parseDeepLinkPath', () => {
  it('accepts ludix.mx HTTPS deep links and preserves path, query, and hash', () => {
    expect(parseDeepLinkPath('https://ludix.mx/play/1234')).toBe('/play/1234')
    expect(parseDeepLinkPath('https://www.ludix.mx/explorar/sistema-solar-crucigrama')).toBe(
      '/explorar/sistema-solar-crucigrama',
    )
    expect(parseDeepLinkPath('https://ludix.mx/explorar?q=planetas#top')).toBe(
      '/explorar?q=planetas#top',
    )
  })

  it('rejects untrusted origins, non-HTTPS schemes, and malformed URLs', () => {
    expect(parseDeepLinkPath('http://ludix.mx/play/1234')).toBeUndefined()
    expect(parseDeepLinkPath('https://evil.example/play/1234')).toBeUndefined()
    expect(parseDeepLinkPath('javascript:alert(1)')).toBeUndefined()
    expect(parseDeepLinkPath('not a url')).toBeUndefined()
  })
})

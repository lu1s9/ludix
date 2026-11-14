import { describe, expect, it } from 'vitest'
import { decodeText, parseCsv } from './csv'

describe('parseCsv', () => {
  it('splits rows and cells on commas', () => {
    expect(parseCsv('a,b,c\n1,2,3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ])
  })

  it('detects semicolons, as spreadsheets in Spanish export them', () => {
    expect(parseCsv('Capital de Francia;París;Roma, Italia')).toEqual([
      ['Capital de Francia', 'París', 'Roma, Italia'],
    ])
  })

  it('detects tabs, as cells pasted from a spreadsheet arrive', () => {
    expect(parseCsv('perro\tdog\ngato, el\tcat')).toEqual([
      ['perro', 'dog'],
      ['gato, el', 'cat'],
    ])
  })

  it('keeps delimiters, quotes and line breaks inside quoted cells', () => {
    expect(parseCsv('"Hola, mundo","dijo ""sí""","dos\nlíneas"')).toEqual([
      ['Hola, mundo', 'dijo "sí"', 'dos\nlíneas'],
    ])
  })

  it('treats a quote in the middle of a cell as a plain character', () => {
    expect(parseCsv('5" de largo,b')).toEqual([['5" de largo', 'b']])
  })

  it('trims cells and drops blank rows', () => {
    expect(parseCsv('  a , b \n\n , \n c,d\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
  })

  it('accepts Windows line endings and a leading byte order mark', () => {
    expect(parseCsv('﻿a,b\r\nc,d\r\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
  })

  it('keeps empty cells in the middle of a row', () => {
    expect(parseCsv('a,,c')).toEqual([['a', '', 'c']])
  })

  it('reads a single column', () => {
    expect(parseCsv('sol\nluna\n')).toEqual([['sol'], ['luna']])
  })

  it('returns nothing for empty text', () => {
    expect(parseCsv('')).toEqual([])
    expect(parseCsv('\n\n')).toEqual([])
  })
})

describe('decodeText', () => {
  it('reads UTF-8', () => {
    expect(decodeText(new TextEncoder().encode('ñandú').buffer as ArrayBuffer)).toBe('ñandú')
  })

  it('falls back to Windows-1252 for older spreadsheet exports', () => {
    // "ñandú" in Windows-1252: ñ = 0xF1, ú = 0xFA.
    const bytes = new Uint8Array([0xf1, 0x61, 0x6e, 0x64, 0xfa])
    expect(decodeText(bytes.buffer)).toBe('ñandú')
  })
})

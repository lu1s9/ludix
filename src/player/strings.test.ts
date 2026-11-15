import { describe, expect, it } from 'vitest'
import { LOCALES } from '@/core/types'
import { playerStrings } from './strings'

describe('player strings', () => {
  it.each(LOCALES)('has every text in %s', (locale) => {
    expect(Object.keys(playerStrings[locale]).sort()).toEqual(Object.keys(playerStrings.es).sort())
    for (const value of Object.values(playerStrings[locale])) {
      expect(typeof value === 'function' || value.trim().length > 0).toBe(true)
    }
  })

  it('has the texts of the Bloques style', () => {
    const { es, en } = playerStrings
    expect([es.finalTitle, en.finalTitle]).toEqual(['¡Lo lograste!', 'You did it!'])
    expect([es.pairs(1, 4), en.pairs(1, 4)]).toEqual(['Parejas: 1 de 4', 'Pairs: 1 of 4'])
    expect([es.placeHere, en.placeHere]).toEqual(['Toca para colocar aquí', 'Tap to place here'])
    expect([es.placeAll, en.placeAll]).toEqual([
      'Coloca todos para comprobar.',
      'Place them all to check.',
    ])
    expect([es.correctSub, en.correctSub]).toEqual(['¡Muy bien, sigue así!', 'Great, keep going!'])
    expect([es.incorrectSub, en.incorrectSub]).toEqual([
      'La respuesta correcta está marcada.',
      'The correct answer is marked.',
    ])
  })

  it('tells a right question from a wrong one in the final summary', () => {
    expect(playerStrings.es.questionResult(2, true)).toBe('Pregunta 2: correcta')
    expect(playerStrings.es.questionResult(3, false)).toBe('Pregunta 3: incorrecta')
    expect(playerStrings.en.questionResult(2, true)).toBe('Question 2: correct')
    expect(playerStrings.en.questionResult(3, false)).toBe('Question 3: incorrect')
  })
})

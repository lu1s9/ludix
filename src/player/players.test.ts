// Renders every player to a string, as the first screen a player sees. There
// is no browser here, so this only proves that each one renders and shows the
// texts and marks it must; what happens after a tap is not covered.
import { describe, expect, it } from 'vitest'
import { createSSRApp, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import CrosswordPlayer from '@/activities/crossword/Player.vue'
import GroupingPlayer from '@/activities/grouping/Player.vue'
import MatchingPlayer from '@/activities/matching/Player.vue'
import MemoryPlayer from '@/activities/memory/Player.vue'
import MultipleChoicePlayer from '@/activities/multiple-choice/Player.vue'
import TrueFalsePlayer from '@/activities/true-false/Player.vue'
import WordSearchPlayer from '@/activities/word-search/Player.vue'
import {
  SCHEMA_VERSION,
  THEME_IDS,
  type Activity,
  type ActivityType,
  type ContentByType,
  type Locale,
  type ThemeId,
} from '@/core/types'
import PlayerShell from './PlayerShell.vue'

const players: Record<ActivityType, Component> = {
  'multiple-choice': MultipleChoicePlayer,
  'true-false': TrueFalsePlayer,
  matching: MatchingPlayer,
  memory: MemoryPlayer,
  grouping: GroupingPlayer,
  'word-search': WordSearchPlayer,
  crossword: CrosswordPlayer,
}

const contents: ContentByType = {
  'multiple-choice': {
    shuffle: false,
    questions: [
      {
        id: 'q1',
        prompt: { es: 'Planeta más grande', en: 'Largest planet' },
        options: [
          { id: 'o1', text: { es: 'Marte', en: 'Mars' }, correct: false },
          { id: 'o2', text: { es: 'Júpiter', en: 'Jupiter' }, correct: true },
        ],
      },
      {
        id: 'q2',
        prompt: { es: 'Otra', en: 'Another' },
        options: [
          { id: 'o3', text: { es: 'Sí', en: 'Yes' }, correct: true },
          { id: 'o4', text: { es: 'No', en: 'No' }, correct: false },
        ],
      },
    ],
  },
  'true-false': {
    shuffle: false,
    statements: [
      { id: 's1', text: { es: 'El Sol es una estrella.', en: 'The Sun is a star.' }, answer: true },
      {
        id: 's2',
        text: { es: 'La Luna es un planeta.', en: 'The Moon is a planet.' },
        answer: false,
      },
      { id: 's3', text: { es: 'Marte es rojo.', en: 'Mars is red.' }, answer: true },
    ],
  },
  matching: {
    pairs: [
      { id: 'p1', prompt: { es: 'Vaca', en: 'Cow' }, match: { es: 'Becerro', en: 'Calf' } },
      { id: 'p2', prompt: { es: 'Perro', en: 'Dog' }, match: { es: 'Cachorro', en: 'Puppy' } },
    ],
  },
  memory: {
    pairs: [
      { id: 'm1', first: { text: { es: 'Sol', en: 'Sun' } }, second: { text: {} } },
      { id: 'm2', first: { text: { es: 'Luna', en: 'Moon' } }, second: { text: {} } },
    ],
  },
  grouping: {
    groups: [
      {
        id: 'g1',
        name: { es: 'Mamíferos', en: 'Mammals' },
        items: [
          { id: 'i1', text: { es: 'Perro', en: 'Dog' } },
          { id: 'i2', text: { es: 'Ballena', en: 'Whale' } },
        ],
      },
      {
        id: 'g2',
        name: { es: 'Aves', en: 'Birds' },
        items: [{ id: 'i3', text: { es: 'Águila', en: 'Eagle' } }],
      },
    ],
  },
  'word-search': {
    words: [{ id: 'w1', text: { es: 'Sol', en: 'Sun' } }],
    size: 3,
    diagonals: false,
    backwards: false,
    grids: {
      es: {
        rows: ['SOL', 'XYZ', 'QWE'],
        placements: [{ word: 'SOL', row: 0, col: 0, dRow: 0, dCol: 1 }],
      },
      en: {
        rows: ['SUN', 'XYZ', 'QWE'],
        placements: [{ word: 'SUN', row: 0, col: 0, dRow: 0, dCol: 1 }],
      },
    },
  },
  crossword: {
    entries: [{ id: 'e1', answer: { es: 'Sol', en: 'Sun' }, clue: { es: 'Estrella', en: 'Star' } }],
    layouts: {
      es: {
        width: 3,
        height: 1,
        placements: [
          { entryId: 'e1', answer: 'SOL', row: 0, col: 0, direction: 'across', number: 1 },
        ],
      },
      en: {
        width: 3,
        height: 1,
        placements: [
          { entryId: 'e1', answer: 'SUN', row: 0, col: 0, direction: 'across', number: 1 },
        ],
      },
    },
  },
}

function render(type: ActivityType, locale: Locale = 'es', theme: ThemeId = 'default') {
  const activity: Activity = {
    id: 'a1',
    schemaVersion: SCHEMA_VERSION,
    type,
    title: { es: 'Título', en: 'Title' },
    locales: ['es', 'en'],
    theme,
    content: contents[type],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  return renderToString(createSSRApp(PlayerShell, { activity, locale, player: players[type] }))
}

/** How many times `piece` appears in `html`. */
const count = (html: string, piece: string) => html.split(piece).length - 1

describe('players', () => {
  it.each(Object.keys(players) as ActivityType[])('%s renders in every theme', async (type) => {
    for (const theme of THEME_IDS) {
      const html = await render(type, 'es', theme)
      expect(html).toContain(`data-theme="${theme}"`)
      expect(html).not.toContain('Esta actividad todavía no tiene contenido.')
    }
  })

  it('multiple choice letters its options and shows the progress twice: text and segments', async () => {
    const html = await render('multiple-choice')
    expect(html).toContain('1 de 2')
    expect(count(html, 'class="is-current"')).toBe(1)
    expect(html).toMatch(/ap-badge[^>]*>\s*(<!--.*?-->)*\s*A/)
    expect(html).toMatch(/ap-badge[^>]*>\s*(<!--.*?-->)*\s*B/)
    expect(count(html, 'type="radio"')).toBe(2)
    expect(html).toContain('disabled')
    expect(html).toContain('Comprobar')
  })

  it('true or false keeps the progress text next to one segment per statement', async () => {
    const html = await render('true-false')
    expect(html).toContain('1 de 3')
    expect(html).toMatch(
      /class="ap-progress"[^>]*>(\s|<!--.*?-->)*(<span[^>]*><\/span>(\s|<!--.*?-->)*){3}<\/div>/,
    )
    // Neither answer is chosen yet (the third button is the other language).
    expect(count(html, 'aria-pressed="false"')).toBe(3)
  })

  it('matching counts the pairs and the mistakes', async () => {
    expect(await render('matching')).toContain('Parejas: 0 de 2')
    expect(await render('matching')).toContain('Errores: 0')
    expect(await render('matching', 'en')).toContain('Pairs: 0 of 2')
  })

  it('memory counts the pairs and the moves', async () => {
    const html = await render('memory')
    expect(html).toContain('Parejas: 0 de 2')
    expect(html).toContain('Movimientos: 0')
    expect(count(html, 'Carta ')).toBe(4)
  })

  it('grouping counts what is left to place and says why Check is off', async () => {
    const html = await render('grouping')
    expect(html).toContain('Por colocar · 3')
    expect(html).toContain('Coloca todos para comprobar.')
    // Nothing is selected yet, so no zone offers itself.
    expect(html).not.toContain('Toca para colocar aquí')
    expect(await render('grouping', 'en')).toContain('Place them all to check.')
  })

  it('word search and crossword keep their live regions', async () => {
    expect(await render('word-search')).toMatch(/role="status"[^>]*>\s*Encontradas: 0 de 1/)
    expect(count(await render('crossword'), 'role="status"')).toBe(1)
  })
})

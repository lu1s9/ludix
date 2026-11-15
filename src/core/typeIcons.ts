import type { ActivityType } from './types'

/**
 * The icon of each activity type: a 24×24 drawing made of strokes, with the
 * colour of the drawing and of the tile behind it. Kept as plain data so the
 * app and the exported players can share it.
 */
export interface TypeIconDef {
  /** Tile colour. */
  bg: string
  /** Stroke colour. */
  fg: string
  /** SVG shapes, drawn with `currentColor`. Fixed markup, never user content. */
  paths: string
}

export const typeIcons: Record<ActivityType, TypeIconDef> = {
  'multiple-choice': {
    bg: '#DBEAFE',
    fg: '#1D4ED8',
    paths:
      '<circle cx="6" cy="7" r="2.5"/><path d="M11.5 7H20M11.5 17H20"/><circle cx="6" cy="17" r="2.5"/><path d="M4.8 17l1 1 1.7-2"/>',
  },
  'true-false': {
    bg: '#DCFCE7',
    fg: '#15803D',
    paths: '<path d="M3 12.5l3 3 5-6.5"/><path d="M15 8.5l6 6M21 8.5l-6 6"/>',
  },
  matching: {
    bg: '#EDE9FE',
    fg: '#6D28D9',
    paths:
      '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 6c6 0 4 12 10 12M7 18c6 0 4-12 10-12"/>',
  },
  memory: {
    bg: '#FCE7F3',
    fg: '#BE185D',
    paths:
      '<rect x="2.5" y="5" width="9" height="13" rx="2"/><rect x="12.5" y="5" width="9" height="13" rx="2"/><path d="M5.5 10a1.5 1.5 0 1 1 2 1.4V12.5M7 15h.01"/>',
  },
  grouping: {
    bg: '#FEF3C7',
    fg: '#B45309',
    paths:
      '<path d="M3 13h7v7H3zM14 13h7v7h-7z"/><path d="M6.5 3v6M4.5 7l2 2 2-2M17.5 3v6M15.5 7l2 2 2-2"/>',
  },
  'word-search': {
    bg: '#CCFBF1',
    fg: '#0F766E',
    paths:
      '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18" stroke-width="1.2"/><path d="M5.5 5.5l13 13" stroke-width="3"/>',
  },
  crossword: {
    bg: '#FFEDD5',
    fg: '#C2410C',
    paths: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/><path d="M9 9h6v6H9z" stroke-width="1.2"/>',
  },
}

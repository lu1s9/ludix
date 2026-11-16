// The activity JSON is the contract shared by the editor, the player,
// the HTML export and the database. Keep this file free of Vue imports.

export const ACTIVITY_TYPES = [
  'multiple-choice',
  'true-false',
  'matching',
  'memory',
  'grouping',
  'word-search',
  'crossword',
] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

/**
 * Every language the app and the activities can be written in, with the
 * name each language gives itself. Adding a language starts here; the steps
 * are in CONTRIBUTING.md.
 */
export const LANGUAGES = {
  es: 'Español',
  en: 'English',
} as const
export type Locale = keyof typeof LANGUAGES
export const LOCALES = Object.keys(LANGUAGES) as Locale[]

export const THEME_IDS = ['default', 'ocean', 'forest', 'sunset', 'night'] as const
export type ThemeId = (typeof THEME_IDS)[number]

export const SCHEMA_VERSION = 2

export type LocalizedText = Partial<Record<Locale, string>>

/**
 * What an image shows, for someone who cannot see it: the players use it as
 * the alternative text. Optional everywhere, and only used next to an `image`.
 */
export type ImageAlt = LocalizedText

export interface MultipleChoiceContent {
  questions: {
    id: string
    prompt: LocalizedText
    /** URL or data URI. */
    image?: string
    imageAlt?: ImageAlt
    options: { id: string; text: LocalizedText; correct: boolean }[]
  }[]
  shuffle: boolean
}

export interface TrueFalseContent {
  statements: {
    id: string
    text: LocalizedText
    /** URL or data URI. */
    image?: string
    imageAlt?: ImageAlt
    answer: boolean
  }[]
  shuffle: boolean
}

export interface MatchingContent {
  /** The player shows the prompt (text and/or image) and asks for its match. */
  pairs: {
    id: string
    prompt: LocalizedText
    image?: string
    imageAlt?: ImageAlt
    match: LocalizedText
  }[]
}

export interface CardFace {
  text: LocalizedText
  image?: string
  imageAlt?: ImageAlt
}

export interface MemoryContent {
  /** A pair whose second face is empty is played as two copies of the first. */
  pairs: { id: string; first: CardFace; second: CardFace }[]
}

export interface GroupingContent {
  groups: {
    id: string
    name: LocalizedText
    items: { id: string; text: LocalizedText; image?: string; imageAlt?: ImageAlt }[]
  }[]
}

export interface WordSearchPlacement {
  /** The word as written in the grid: uppercase, no spaces or accents. */
  word: string
  row: number
  col: number
  /** Step per letter: -1, 0 or 1 on each axis. */
  dRow: number
  dCol: number
}

export interface WordSearchGrid {
  /** One string per row, one character per cell. */
  rows: string[]
  placements: WordSearchPlacement[]
}

export interface WordSearchContent {
  words: { id: string; text: LocalizedText }[]
  size: number
  diagonals: boolean
  backwards: boolean
  /**
   * The generated grid is stored, one per language, so what is printed
   * always matches what is played.
   */
  grids: Partial<Record<Locale, WordSearchGrid>>
}

export type CrosswordDirection = 'across' | 'down'

export interface CrosswordPlacement {
  entryId: string
  /** The answer as written in the grid: uppercase, no spaces or accents. */
  answer: string
  row: number
  col: number
  direction: CrosswordDirection
  /** Clue number shown in the first cell. */
  number: number
}

export interface CrosswordLayout {
  width: number
  height: number
  placements: CrosswordPlacement[]
}

export interface CrosswordContent {
  entries: { id: string; answer: LocalizedText; clue: LocalizedText }[]
  /** Stored per language, like the word search grid. */
  layouts: Partial<Record<Locale, CrosswordLayout>>
}

export interface ContentByType {
  'multiple-choice': MultipleChoiceContent
  'true-false': TrueFalseContent
  matching: MatchingContent
  memory: MemoryContent
  grouping: GroupingContent
  'word-search': WordSearchContent
  crossword: CrosswordContent
}

export interface Activity<T extends ActivityType = ActivityType> {
  /** UUID. */
  id: string
  /** Bump and add a migration whenever the format changes. */
  schemaVersion: typeof SCHEMA_VERSION
  type: T
  title: LocalizedText
  instructions?: LocalizedText
  /** Languages the activity is written in; bilingual is ['es', 'en']. */
  locales: Locale[]
  theme: ThemeId
  content: ContentByType[T]
  /** ISO 8601 timestamps. */
  createdAt: string
  updatedAt: string
}

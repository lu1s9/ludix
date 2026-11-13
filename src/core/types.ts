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

export const LOCALES = ['es', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const THEME_IDS = ['default'] as const
export type ThemeId = (typeof THEME_IDS)[number]

export const SCHEMA_VERSION = 1

export type LocalizedText = Partial<Record<Locale, string>>

export interface MultipleChoiceContent {
  questions: {
    id: string
    prompt: LocalizedText
    /** URL or data URI. */
    image?: string
    options: { id: string; text: LocalizedText; correct: boolean }[]
  }[]
  shuffle: boolean
}

/** Placeholder for activity types whose content is defined in a later phase. */
export type PendingContent = Record<string, unknown>

export interface ContentByType {
  'multiple-choice': MultipleChoiceContent
  'true-false': PendingContent
  matching: PendingContent
  memory: PendingContent
  grouping: PendingContent
  'word-search': PendingContent
  crossword: PendingContent
}

export interface Activity<T extends ActivityType = ActivityType> {
  /** UUID. */
  id: string
  /** Bump and add a migration whenever the format changes. */
  schemaVersion: typeof SCHEMA_VERSION
  type: T
  title: string
  instructions?: string
  /** Languages the activity is written in; bilingual is ['es', 'en']. */
  locales: Locale[]
  theme: ThemeId
  content: ContentByType[T]
  /** ISO 8601 timestamps. */
  createdAt: string
  updatedAt: string
}

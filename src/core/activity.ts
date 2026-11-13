import {
  SCHEMA_VERSION,
  type Activity,
  type ActivityType,
  type ContentByType,
  type Locale,
  type LocalizedText,
} from './types'

/** Builds a new, untitled activity written in a single language. */
export function createActivity<T extends ActivityType>(
  type: T,
  content: ContentByType[T],
  locale: Locale,
): Activity<T> {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    schemaVersion: SCHEMA_VERSION,
    type,
    title: '',
    locales: [locale],
    theme: 'default',
    content,
    createdAt: now,
    updatedAt: now,
  }
}

/** Text in the requested language, falling back to any language that has text. */
export function resolveText(text: LocalizedText, locale: Locale): string {
  return text[locale] || Object.values(text).find(Boolean) || ''
}

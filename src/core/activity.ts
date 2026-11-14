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
    title: {},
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

/**
 * The language to show an activity in: the wanted one (for example the
 * language of the app or the browser) if the activity has it, otherwise its
 * first language.
 */
export function preferredLocale(activity: Pick<Activity, 'locales'>, wanted: string): Locale {
  const short = wanted.slice(0, 2).toLowerCase()
  return activity.locales.find((locale) => locale === short) ?? activity.locales[0] ?? 'es'
}

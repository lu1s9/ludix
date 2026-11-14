import { LOCALES, SCHEMA_VERSION } from './types'

// Activities saved by older versions of the app are brought up to the
// current format every time they are read (storage, import, shared links).
// Each step takes one version to the next; nothing is ever deleted.

type Fields = Record<string, unknown>

const isRecord = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * v1 → v2: the title and the instructions became one text per language.
 * The old single text is kept under the activity's first language.
 */
function toVersion2(activity: Fields): Fields {
  const first = Array.isArray(activity.locales) ? activity.locales[0] : undefined
  const locale = LOCALES.find((item) => item === first) ?? LOCALES[0]
  const localized = (text: unknown) =>
    typeof text === 'string' ? (text ? { [locale]: text } : {}) : text

  const next: Fields = { ...activity, schemaVersion: 2, title: localized(activity.title) }
  if ('instructions' in activity) next.instructions = localized(activity.instructions)
  return next
}

const steps: Record<number, (activity: Fields) => Fields> = {
  1: toVersion2,
}

/**
 * Returns the data in the current format. Anything that is not an activity
 * from a known older version is returned untouched, for validation to judge.
 */
export function migrateActivity(data: unknown): unknown {
  let current = data
  while (
    isRecord(current) &&
    typeof current.schemaVersion === 'number' &&
    current.schemaVersion < SCHEMA_VERSION &&
    steps[current.schemaVersion]
  ) {
    current = steps[current.schemaVersion](current)
  }
  return current
}

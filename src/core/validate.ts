import * as v from 'valibot'
import {
  ACTIVITY_TYPES,
  LOCALES,
  SCHEMA_VERSION,
  THEME_IDS,
  type Activity,
  type ActivityType,
} from './types'

const LocalizedTextSchema = v.strictObject({
  es: v.optional(v.string()),
  en: v.optional(v.string()),
})

const MultipleChoiceContentSchema = v.object({
  questions: v.array(
    v.object({
      id: v.pipe(v.string(), v.nonEmpty()),
      prompt: LocalizedTextSchema,
      image: v.optional(v.string()),
      options: v.pipe(
        v.array(
          v.object({
            id: v.pipe(v.string(), v.nonEmpty()),
            text: LocalizedTextSchema,
            correct: v.boolean(),
          }),
        ),
        v.minLength(2, 'A question needs at least two options'),
        v.check(
          (options) => options.some((option) => option.correct),
          'A question needs at least one correct option',
        ),
      ),
    }),
  ),
  shuffle: v.boolean(),
})

// Types without a defined content shape yet only need to be an object.
const PendingContentSchema = v.record(v.string(), v.unknown())

const contentSchemas: Record<ActivityType, v.GenericSchema> = {
  'multiple-choice': MultipleChoiceContentSchema,
  'true-false': PendingContentSchema,
  matching: PendingContentSchema,
  memory: PendingContentSchema,
  grouping: PendingContentSchema,
  'word-search': PendingContentSchema,
  crossword: PendingContentSchema,
}

const EnvelopeSchema = v.object({
  id: v.pipe(v.string(), v.uuid()),
  schemaVersion: v.literal(SCHEMA_VERSION),
  type: v.picklist(ACTIVITY_TYPES),
  title: v.string(),
  instructions: v.optional(v.string()),
  locales: v.pipe(v.array(v.picklist(LOCALES)), v.minLength(1)),
  theme: v.picklist(THEME_IDS),
  content: v.unknown(),
  createdAt: v.pipe(v.string(), v.isoTimestamp()),
  updatedAt: v.pipe(v.string(), v.isoTimestamp()),
})

export type ValidationResult = { ok: true; activity: Activity } | { ok: false; issues: string[] }

function describeIssues(issues: v.BaseIssue<unknown>[], prefix = ''): string[] {
  return issues.map((issue) => {
    const path = [prefix, v.getDotPath(issue)].filter(Boolean).join('.')
    return path ? `${path}: ${issue.message}` : issue.message
  })
}

/** Checks that unknown data (storage, import, network) is a well-formed activity. */
export function validateActivity(input: unknown): ValidationResult {
  const envelope = v.safeParse(EnvelopeSchema, input)
  if (!envelope.success) {
    return { ok: false, issues: describeIssues(envelope.issues) }
  }

  const content = v.safeParse(contentSchemas[envelope.output.type], envelope.output.content)
  if (!content.success) {
    return { ok: false, issues: describeIssues(content.issues, 'content') }
  }

  return { ok: true, activity: { ...envelope.output, content: content.output } as Activity }
}

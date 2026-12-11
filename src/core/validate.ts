import * as v from 'valibot'
import { migrateActivity } from './migrate'
import {
  ACTIVITY_TYPES,
  LOCALES,
  SCHEMA_VERSION,
  THEME_IDS,
  type Activity,
  type ActivityType,
} from './types'

// Schemas check shape only. Unfinished work (a question with no correct
// option, an empty pair) is valid: stored work must always stay readable.

const Id = v.pipe(v.string(), v.nonEmpty())
// Puzzle grids are small. The limits keep a hostile shared activity from
// making the player draw millions of cells.
const MAX_GRID = 60
const Index = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(MAX_GRID))
const Step = v.picklist([-1, 0, 1])
// An embedded raster image (no SVG) or a web address; nothing else can be an image source.
const Image = v.optional(
  v.pipe(v.string(), v.regex(/^(?:data:image\/(?:jpeg|png|webp|gif);base64,|https?:\/\/|$)/)),
)

/** One optional value per supported language, and no other keys. */
const perLocale = <T extends v.GenericSchema>(schema: T) =>
  v.strictObject(Object.fromEntries(LOCALES.map((locale) => [locale, v.optional(schema)])))

const LocalizedText = perLocale(v.string())
// The description of an image. Declared next to every `image`, so it is kept:
// keys a schema does not name are dropped.
const ImageAlt = v.optional(LocalizedText)

const MultipleChoiceContent = v.object({
  questions: v.array(
    v.object({
      id: Id,
      prompt: LocalizedText,
      image: Image,
      imageAlt: ImageAlt,
      options: v.pipe(
        v.array(v.object({ id: Id, text: LocalizedText, correct: v.boolean() })),
        v.minLength(2, 'A question needs at least two options'),
      ),
    }),
  ),
  shuffle: v.boolean(),
})

const TrueFalseContent = v.object({
  statements: v.array(
    v.object({
      id: Id,
      text: LocalizedText,
      image: Image,
      imageAlt: ImageAlt,
      answer: v.boolean(),
    }),
  ),
  shuffle: v.boolean(),
})

const MatchingContent = v.object({
  pairs: v.array(
    v.object({
      id: Id,
      prompt: LocalizedText,
      image: Image,
      imageAlt: ImageAlt,
      match: LocalizedText,
    }),
  ),
})

const CardFace = v.object({ text: LocalizedText, image: Image, imageAlt: ImageAlt })

const MemoryContent = v.object({
  pairs: v.array(v.object({ id: Id, first: CardFace, second: CardFace })),
})

const GroupingContent = v.object({
  groups: v.array(
    v.object({
      id: Id,
      name: LocalizedText,
      items: v.array(v.object({ id: Id, text: LocalizedText, image: Image, imageAlt: ImageAlt })),
    }),
  ),
})

const WordSearchContent = v.object({
  words: v.array(v.object({ id: Id, text: LocalizedText })),
  size: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_GRID)),
  diagonals: v.boolean(),
  backwards: v.boolean(),
  grids: perLocale(
    v.object({
      rows: v.pipe(v.array(v.pipe(v.string(), v.maxLength(MAX_GRID))), v.maxLength(MAX_GRID)),
      placements: v.array(
        v.object({ word: v.string(), row: Index, col: Index, dRow: Step, dCol: Step }),
      ),
    }),
  ),
})

const CrosswordContent = v.object({
  entries: v.array(v.object({ id: Id, answer: LocalizedText, clue: LocalizedText })),
  layouts: perLocale(
    v.object({
      width: Index,
      height: Index,
      placements: v.array(
        v.object({
          entryId: Id,
          answer: v.string(),
          row: Index,
          col: Index,
          direction: v.picklist(['across', 'down']),
          number: v.pipe(v.number(), v.integer(), v.minValue(1)),
        }),
      ),
    }),
  ),
})

const contentSchemas: Record<ActivityType, v.GenericSchema> = {
  'multiple-choice': MultipleChoiceContent,
  'true-false': TrueFalseContent,
  matching: MatchingContent,
  memory: MemoryContent,
  grouping: GroupingContent,
  'word-search': WordSearchContent,
  crossword: CrosswordContent,
}

const EnvelopeSchema = v.object({
  id: v.pipe(v.string(), v.uuid()),
  schemaVersion: v.literal(SCHEMA_VERSION),
  type: v.picklist(ACTIVITY_TYPES),
  title: LocalizedText,
  instructions: v.optional(LocalizedText),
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
  // Older formats are upgraded first, so the rest of the app sees only one.
  const envelope = v.safeParse(EnvelopeSchema, migrateActivity(input))
  if (!envelope.success) {
    return { ok: false, issues: describeIssues(envelope.issues) }
  }

  const content = v.safeParse(contentSchemas[envelope.output.type], envelope.output.content)
  if (!content.success) {
    return { ok: false, issues: describeIssues(content.issues, 'content') }
  }

  return { ok: true, activity: { ...envelope.output, content: content.output } as Activity }
}

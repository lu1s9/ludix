// What the players leave out, and what the editor marks as incomplete because
// of it. One rule per type, used by both: the editor never promises that
// something will or will not show when playing on its own.
//
// Keep this file free of Vue imports: the players are bundled alone.
import { resolveText } from './activity'
import { normalizeWord } from './generators/words'
import { LIMITS } from './limits'
import type {
  Activity,
  CardFace,
  ContentByType,
  CrosswordLayout,
  Locale,
  LocalizedText,
  WordSearchGrid,
} from './types'

type MultipleChoiceQuestion = ContentByType['multiple-choice']['questions'][number]
type TrueFalseStatement = ContentByType['true-false']['statements'][number]
type MatchingPair = ContentByType['matching']['pairs'][number]
type MemoryPair = ContentByType['memory']['pairs'][number]
type GroupingItem = ContentByType['grouping']['groups'][number]['items'][number]
type Word = ContentByType['word-search']['words'][number]
type CrosswordEntry = ContentByType['crossword']['entries'][number]

/** Whether a text is written in any language. */
export const hasText = (text: LocalizedText) => Object.values(text).some(Boolean)

// --- What the players show -------------------------------------------------

/** Multiple choice: a question needs something to ask and two written options to choose from. */
export function isQuestionPlayable(
  question: Pick<MultipleChoiceQuestion, 'prompt' | 'image' | 'options'>,
  locale: Locale,
): boolean {
  const written = question.options.filter((option) => resolveText(option.text, locale))
  return Boolean(resolveText(question.prompt, locale) || question.image) && written.length >= 2
}

/** True or false: a statement needs text or an image. */
export function isStatementPlayable(
  statement: Pick<TrueFalseStatement, 'text' | 'image'>,
  locale: Locale,
): boolean {
  return Boolean(resolveText(statement.text, locale) || statement.image)
}

/** Matching: a pair needs something to show on both sides. */
export function isMatchingPairPlayable(
  pair: Pick<MatchingPair, 'prompt' | 'image' | 'match'>,
  locale: Locale,
): boolean {
  return Boolean(
    (resolveText(pair.prompt, locale) || pair.image) && resolveText(pair.match, locale),
  )
}

/** A card with neither text nor image. */
export function isCardFaceEmpty(face: CardFace, locale: Locale): boolean {
  return !resolveText(face.text, locale) && !face.image
}

/** Memory: a pair needs its first card; an empty second one is a copy of the first. */
export function isMemoryPairPlayable(
  pair: Pick<MemoryPair, 'first' | 'second'>,
  locale: Locale,
): boolean {
  return !isCardFaceEmpty(pair.first, locale)
}

/** Grouping: an item needs text or an image. */
export function isGroupingItemPlayable(
  item: Pick<GroupingItem, 'text' | 'image'>,
  locale: Locale,
): boolean {
  return Boolean(resolveText(item.text, locale) || item.image)
}

/** Word search: the words to find are the ones hidden in the stored grid. */
export function isWordPlayable(text: string, grid: WordSearchGrid | undefined): boolean {
  const word = normalizeWord(text)
  return Boolean(grid?.placements.some((placement) => placement.word === word))
}

/** Crossword: the words to solve are the ones placed in the stored layout. */
export function isCrosswordEntryPlayable(
  entry: Pick<CrosswordEntry, 'id'>,
  layout: CrosswordLayout | undefined,
): boolean {
  return Boolean(layout?.placements.some((placement) => placement.entryId === entry.id))
}

// --- Items nobody has started ----------------------------------------------
// Such as the empty ones a new activity starts with. The spreadsheet import
// replaces them, and the editor does not call them incomplete.

export const isQuestionBlank = (question: MultipleChoiceQuestion) =>
  !hasText(question.prompt) &&
  !question.image &&
  !question.options.some((option) => hasText(option.text))

export const isStatementBlank = (statement: TrueFalseStatement) =>
  !hasText(statement.text) && !statement.image

export const isMatchingPairBlank = (pair: MatchingPair) =>
  !hasText(pair.prompt) && !hasText(pair.match) && !pair.image

export const isMemoryPairBlank = (pair: MemoryPair) =>
  !hasText(pair.first.text) && !pair.first.image && !hasText(pair.second.text) && !pair.second.image

export const isGroupingItemBlank = (item: GroupingItem) => !hasText(item.text) && !item.image

export const isWordBlank = (word: Word) => !hasText(word.text)

export const isCrosswordEntryBlank = (entry: CrosswordEntry) =>
  !hasText(entry.answer) && !hasText(entry.clue)

// --- What the editor marks -------------------------------------------------

const idsOf = <T extends { id: string }>(items: T[], incomplete: (item: T) => boolean) =>
  items.filter(incomplete).map((item) => item.id)

/**
 * Ids of the items that were started but will not show when playing in
 * `locale`, in the order they are written.
 */
export function incompleteIds(
  activity: Pick<Activity, 'type' | 'content'>,
  locale: Locale,
): string[] {
  const typed = activity as {
    [T in keyof ContentByType]: { type: T; content: ContentByType[T] }
  }[keyof ContentByType]
  switch (typed.type) {
    case 'multiple-choice':
      return idsOf(
        typed.content.questions,
        (question) => !isQuestionBlank(question) && !isQuestionPlayable(question, locale),
      )
    case 'true-false':
      return idsOf(
        typed.content.statements,
        (statement) => !isStatementBlank(statement) && !isStatementPlayable(statement, locale),
      )
    case 'matching':
      return idsOf(
        typed.content.pairs,
        (pair) => !isMatchingPairBlank(pair) && !isMatchingPairPlayable(pair, locale),
      )
    case 'memory':
      return idsOf(
        typed.content.pairs,
        (pair) => !isMemoryPairBlank(pair) && !isMemoryPairPlayable(pair, locale),
      )
    case 'grouping':
      return typed.content.groups.flatMap((group) =>
        idsOf(
          group.items,
          (item) => !isGroupingItemBlank(item) && !isGroupingItemPlayable(item, locale),
        ),
      )
    case 'word-search': {
      // The same grid the player reads.
      const { grids } = typed.content
      const grid = grids[locale] ?? Object.values(grids)[0]
      return idsOf(
        typed.content.words,
        (word) => Boolean(word.text[locale]) && !isWordPlayable(word.text[locale] ?? '', grid),
      )
    }
    case 'crossword': {
      // The same layout the player reads.
      const { layouts } = typed.content
      const layout = layouts[locale] ?? Object.values(layouts)[0]
      return idsOf(
        typed.content.entries,
        (entry) => !isCrosswordEntryBlank(entry) && !isCrosswordEntryPlayable(entry, layout),
      )
    }
    default:
      return []
  }
}

// --- Fewer than the type needs ---------------------------------------------

export interface Shortfall {
  /** Items that will show when playing. */
  count: number
  /** How many the type needs to play well. */
  min: number
  unit: 'pairs' | 'groups' | 'words'
}

/**
 * What a started activity lacks to reach the minimum of its type, counting
 * only what will show when playing in `locale`. Undefined when it has enough,
 * when nobody has started it, and for the types that play well with one item.
 * It is advice for the editor: nothing stops such an activity from being
 * saved or played.
 */
export function playableShortfall(
  activity: Pick<Activity, 'type' | 'content'>,
  locale: Locale,
): Shortfall | undefined {
  const typed = activity as {
    [T in keyof ContentByType]: { type: T; content: ContentByType[T] }
  }[keyof ContentByType]
  const short = (
    started: boolean,
    count: number,
    min: number,
    unit: Shortfall['unit'],
  ): Shortfall | undefined => (started && count < min ? { count, min, unit } : undefined)

  switch (typed.type) {
    case 'matching': {
      const { pairs } = typed.content
      return short(
        pairs.some((pair) => !isMatchingPairBlank(pair)),
        pairs.filter((pair) => isMatchingPairPlayable(pair, locale)).length,
        LIMITS.matching.items.min,
        'pairs',
      )
    }
    case 'memory': {
      const { pairs } = typed.content
      return short(
        pairs.some((pair) => !isMemoryPairBlank(pair)),
        pairs.filter((pair) => isMemoryPairPlayable(pair, locale)).length,
        LIMITS.memory.items.min,
        'pairs',
      )
    }
    case 'grouping': {
      const { groups } = typed.content
      return short(
        groups.some((group) => group.items.some((item) => !isGroupingItemBlank(item))),
        groups.filter((group) => group.items.some((item) => isGroupingItemPlayable(item, locale)))
          .length,
        LIMITS.grouping.groups.min,
        'groups',
      )
    }
    case 'crossword': {
      const { entries, layouts } = typed.content
      const layout = layouts[locale] ?? Object.values(layouts)[0]
      return short(
        entries.some((entry) => !isCrosswordEntryBlank(entry)),
        entries.filter((entry) => isCrosswordEntryPlayable(entry, layout)).length,
        LIMITS.crossword.items.min,
        'words',
      )
    }
    default:
      return undefined
  }
}

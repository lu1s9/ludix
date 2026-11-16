// What the players leave out, and what the editor marks as incomplete because
// of it. One rule per type, used by both: the editor never promises that
// something will or will not show when playing on its own.
//
// Keep this file free of Vue imports: the players are bundled alone.
import { resolveText } from './activity'
import { normalizeWord } from './generators/words'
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
 * `locale`, in the order they are written. Multiple choice and true/false
 * have none: their players show every question.
 */
export function incompleteIds(
  activity: Pick<Activity, 'type' | 'content'>,
  locale: Locale,
): string[] {
  const typed = activity as {
    [T in keyof ContentByType]: { type: T; content: ContentByType[T] }
  }[keyof ContentByType]
  switch (typed.type) {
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

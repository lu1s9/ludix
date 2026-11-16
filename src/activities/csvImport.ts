// Turns rows of a spreadsheet into items of an activity. One entry per
// type; the column order of each is described to the user in the editor
// (i18n keys `csv.columns.<type>`).
import type {
  ActivityType,
  ContentByType,
  CrosswordContent,
  GroupingContent,
  Locale,
  MatchingContent,
  MemoryContent,
  MultipleChoiceContent,
  TrueFalseContent,
  WordSearchContent,
} from '@/core/types'
import {
  isCrosswordEntryBlank,
  isGroupingItemBlank,
  isMatchingPairBlank,
  isMemoryPairBlank,
  isQuestionBlank,
  isStatementBlank,
  isWordBlank,
  hasText,
} from '@/core/incomplete'
import { fitToLimit, LIMITS, wordSearchMax } from '@/core/limits'

export interface ImportResult {
  added: number
  /** Rows that could not be used (missing or unrecognized values). */
  skipped: number
  /**
   * First cell of each usable row that did not fit because the activity
   * reached its limit, in order. Absent when everything fitted.
   */
  leftOut?: string[]
}

type Importer<T extends ActivityType> = (
  content: ContentByType[T],
  rows: string[][],
  locale: Locale,
) => ImportResult

const id = () => crypto.randomUUID()

const TRUE_WORDS = ['v', 'verdadero', 'verdadera', 'true', 't', 'si', 'sí', 'yes', 'y', '1']
const FALSE_WORDS = ['f', 'falso', 'falsa', 'false', 'no', 'n', '0']

/**
 * Appends one item per usable row, up to `max` items in the list. Items the
 * author left blank (such as the empty ones a new activity starts with) are
 * removed first. A list already over the limit keeps everything it has.
 */
function append<Item>(
  list: Item[],
  isBlank: (item: Item) => boolean,
  max: number,
  rows: string[][],
  toItem: (cells: string[]) => Item | undefined,
): ImportResult {
  const usable = rows.flatMap((cells) => {
    const item = toItem(cells)
    return item === undefined ? [] : [{ item, label: cells[0] }]
  })
  const kept = list.filter((item) => !isBlank(item))
  const { added, skipped: left } = fitToLimit(kept.length, max, usable)
  if (added.length > 0) list.splice(0, list.length, ...kept, ...added.map(({ item }) => item))
  return result(
    added.length,
    rows.length - usable.length,
    left.map(({ label }) => label),
  )
}

function result(added: number, skipped: number, leftOut: string[]): ImportResult {
  return leftOut.length > 0 ? { added, skipped, leftOut } : { added, skipped }
}

const multipleChoice: Importer<'multiple-choice'> = (
  content: MultipleChoiceContent,
  rows,
  locale,
) =>
  append(
    content.questions,
    isQuestionBlank,
    LIMITS['multiple-choice'].items.max,
    rows,
    ([prompt, correct, ...wrong]) => {
      if (!prompt || !correct) return undefined
      const texts = [correct, ...wrong.filter(Boolean)]
      // A question needs two options; the author fills in the missing one.
      if (texts.length < 2) texts.push('')
      return {
        id: id(),
        prompt: { [locale]: prompt },
        options: texts.map((text, index) => ({
          id: id(),
          text: text ? { [locale]: text } : {},
          correct: index === 0,
        })),
      }
    },
  )

const trueFalse: Importer<'true-false'> = (content: TrueFalseContent, rows, locale) =>
  append(
    content.statements,
    isStatementBlank,
    LIMITS['true-false'].items.max,
    rows,
    ([text, answer = '']) => {
      const word = answer.toLowerCase()
      const isTrue = TRUE_WORDS.includes(word)
      if (!text || (!isTrue && !FALSE_WORDS.includes(word))) return undefined
      return { id: id(), text: { [locale]: text }, answer: isTrue }
    },
  )

const matching: Importer<'matching'> = (content: MatchingContent, rows, locale) =>
  append(content.pairs, isMatchingPairBlank, LIMITS.matching.items.max, rows, ([prompt, match]) =>
    prompt && match
      ? { id: id(), prompt: { [locale]: prompt }, match: { [locale]: match } }
      : undefined,
  )

const memory: Importer<'memory'> = (content: MemoryContent, rows, locale) =>
  append(content.pairs, isMemoryPairBlank, LIMITS.memory.items.max, rows, ([first, second]) =>
    first
      ? {
          id: id(),
          first: { text: { [locale]: first } },
          second: { text: second ? { [locale]: second } : {} },
        }
      : undefined,
  )

const grouping: Importer<'grouping'> = (content: GroupingContent, rows, locale) => {
  const usable = rows.filter(([group, item]) => group && item)
  if (usable.length > 0) {
    // Drop blank items and then blank groups, so new rows do not sit among placeholders.
    for (const group of content.groups) {
      group.items = group.items.filter((item) => !isGroupingItemBlank(item))
    }
    content.groups = content.groups.filter((group) => hasText(group.name) || group.items.length > 0)
  }
  const { groups: groupLimit, items: itemLimit } = LIMITS.grouping
  let itemCount = content.groups.reduce((sum, group) => sum + group.items.length, 0)
  let added = 0
  const leftOut: string[] = []
  for (const [name, text] of usable) {
    let group = content.groups.find(
      (item) => item.name[locale]?.toLowerCase() === name.toLowerCase(),
    )
    // A row is left out when there is no room for its item, or for the new group it needs.
    if (itemCount >= itemLimit.max || (!group && content.groups.length >= groupLimit.max)) {
      leftOut.push(text)
      continue
    }
    if (!group) {
      group = { id: id(), name: { [locale]: name }, items: [] }
      content.groups.push(group)
    }
    group.items.push({ id: id(), text: { [locale]: text } })
    itemCount++
    added++
  }
  return result(added, rows.length - usable.length, leftOut)
}

const wordSearch: Importer<'word-search'> = (content: WordSearchContent, rows, locale) =>
  append(content.words, isWordBlank, wordSearchMax(content.size), rows, ([word]) =>
    word ? { id: id(), text: { [locale]: word } } : undefined,
  )

const crossword: Importer<'crossword'> = (content: CrosswordContent, rows, locale) =>
  append(
    content.entries,
    isCrosswordEntryBlank,
    LIMITS.crossword.items.max,
    rows,
    ([answer, clue]) =>
      answer
        ? { id: id(), answer: { [locale]: answer }, clue: clue ? { [locale]: clue } : {} }
        : undefined,
  )

const importers: { [T in ActivityType]: Importer<T> } = {
  'multiple-choice': multipleChoice,
  'true-false': trueFalse,
  matching,
  memory,
  grouping,
  'word-search': wordSearch,
  crossword,
}

/** Adds the rows to the content (in place) as items written in `locale`. */
export function importRows<T extends ActivityType>(
  type: T,
  content: ContentByType[T],
  rows: string[][],
  locale: Locale,
): ImportResult {
  return importers[type](content, rows, locale)
}

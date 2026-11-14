// Turns rows of a spreadsheet into items of an activity. One entry per
// type; the column order of each is described to the user in the editor
// (i18n keys `csv.columns.<type>`).
import type {
  ActivityType,
  ContentByType,
  CrosswordContent,
  GroupingContent,
  Locale,
  LocalizedText,
  MatchingContent,
  MemoryContent,
  MultipleChoiceContent,
  TrueFalseContent,
  WordSearchContent,
} from '@/core/types'

export interface ImportResult {
  added: number
  /** Rows that could not be used (missing or unrecognized values). */
  skipped: number
}

type Importer<T extends ActivityType> = (
  content: ContentByType[T],
  rows: string[][],
  locale: Locale,
) => ImportResult

const id = () => crypto.randomUUID()
const hasText = (text: LocalizedText) => Object.values(text).some(Boolean)

const TRUE_WORDS = ['v', 'verdadero', 'verdadera', 'true', 't', 'si', 'sí', 'yes', 'y', '1']
const FALSE_WORDS = ['f', 'falso', 'falsa', 'false', 'no', 'n', '0']

/**
 * Appends one item per usable row. Items the author left blank (such as the
 * empty ones a new activity starts with) are removed first.
 */
function append<Item>(
  list: Item[],
  isBlank: (item: Item) => boolean,
  rows: string[][],
  toItem: (cells: string[]) => Item | undefined,
): ImportResult {
  const items = rows.map(toItem)
  const usable = items.filter((item) => item !== undefined)
  if (usable.length > 0) {
    const kept = list.filter((item) => !isBlank(item))
    list.splice(0, list.length, ...kept, ...usable)
  }
  return { added: usable.length, skipped: items.length - usable.length }
}

const multipleChoice: Importer<'multiple-choice'> = (
  content: MultipleChoiceContent,
  rows,
  locale,
) =>
  append(
    content.questions,
    (question) =>
      !hasText(question.prompt) &&
      !question.image &&
      !question.options.some((option) => hasText(option.text)),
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
    (statement) => !hasText(statement.text) && !statement.image,
    rows,
    ([text, answer = '']) => {
      const word = answer.toLowerCase()
      const isTrue = TRUE_WORDS.includes(word)
      if (!text || (!isTrue && !FALSE_WORDS.includes(word))) return undefined
      return { id: id(), text: { [locale]: text }, answer: isTrue }
    },
  )

const matching: Importer<'matching'> = (content: MatchingContent, rows, locale) =>
  append(
    content.pairs,
    (pair) => !hasText(pair.prompt) && !hasText(pair.match) && !pair.image,
    rows,
    ([prompt, match]) =>
      prompt && match
        ? { id: id(), prompt: { [locale]: prompt }, match: { [locale]: match } }
        : undefined,
  )

const memory: Importer<'memory'> = (content: MemoryContent, rows, locale) =>
  append(
    content.pairs,
    (pair) =>
      !hasText(pair.first.text) &&
      !pair.first.image &&
      !hasText(pair.second.text) &&
      !pair.second.image,
    rows,
    ([first, second]) =>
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
      group.items = group.items.filter((item) => hasText(item.text) || item.image)
    }
    content.groups = content.groups.filter((group) => hasText(group.name) || group.items.length > 0)
  }
  for (const [name, text] of usable) {
    let group = content.groups.find(
      (item) => item.name[locale]?.toLowerCase() === name.toLowerCase(),
    )
    if (!group) {
      group = { id: id(), name: { [locale]: name }, items: [] }
      content.groups.push(group)
    }
    group.items.push({ id: id(), text: { [locale]: text } })
  }
  return { added: usable.length, skipped: rows.length - usable.length }
}

const wordSearch: Importer<'word-search'> = (content: WordSearchContent, rows, locale) =>
  append(
    content.words,
    (word) => !hasText(word.text),
    rows,
    ([word]) => (word ? { id: id(), text: { [locale]: word } } : undefined),
  )

const crossword: Importer<'crossword'> = (content: CrosswordContent, rows, locale) =>
  append(
    content.entries,
    (entry) => !hasText(entry.answer) && !hasText(entry.clue),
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

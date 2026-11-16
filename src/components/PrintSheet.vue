<script setup lang="ts">
// A worksheet version of an activity, meant for paper: plain black on white,
// in the language chosen for printing rather than the language of the app.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { resolveText } from '@/core/activity'
import { isQuestionPlayable, isStatementPlayable } from '@/core/incomplete'
import { typeIcons } from '@/core/typeIcons'
import type {
  Activity,
  ActivityType,
  ContentByType,
  CrosswordPlacement,
  Locale,
  LocalizedText,
} from '@/core/types'
import { iconAttrs } from './editorStyles'

const props = defineProps<{
  activity: Activity
  locale: Locale
  /** Render the answer key instead of the worksheet. */
  answers?: boolean
  /** Number of this sheet, shown in its footer. */
  page: number
}>()

const { t } = useI18n()
/** Texts of the sheet, in the language being printed. */
const label = (key: string, named: Record<string, unknown> = {}) =>
  t(`print.${key}`, named, { locale: props.locale })
const text = (value: LocalizedText | undefined) => (value ? resolveText(value, props.locale) : '')
const letter = (index: number) => String.fromCharCode(97 + index)

/** The content, when the activity is of the given type. */
function contentOf<T extends ActivityType>(type: T): ContentByType[T] | undefined {
  return props.activity.type === type ? (props.activity.content as ContentByType[T]) : undefined
}

// Like the players, the sheet leaves out what has nothing to show.
const multipleChoice = computed(() => {
  const content = contentOf('multiple-choice')
  return (
    content && {
      questions: content.questions
        .filter((question) => isQuestionPlayable(question, props.locale))
        .map((question) => ({
          ...question,
          options: question.options.filter((option) => text(option.text)),
        })),
    }
  )
})
const trueFalse = computed(() => {
  const content = contentOf('true-false')
  return (
    content && {
      statements: content.statements.filter((statement) =>
        isStatementPlayable(statement, props.locale),
      ),
    }
  )
})
const memory = computed(() => contentOf('memory'))

/** Matching: prompts in order, matches sorted so their position gives nothing away. */
const matching = computed(() => {
  const content = contentOf('matching')
  if (!content) return undefined
  const pairs = content.pairs
    .map((pair) => ({ prompt: text(pair.prompt), image: pair.image, match: text(pair.match) }))
    .filter((pair) => (pair.prompt || pair.image) && pair.match)
  const matches = [...new Set(pairs.map((pair) => pair.match))].sort((a, b) =>
    a.localeCompare(b, props.locale),
  )
  return { pairs, matches }
})

const grouping = computed(() => {
  const content = contentOf('grouping')
  if (!content) return undefined
  const groups = content.groups.map((group) => ({
    name: text(group.name),
    items: group.items
      .map((item) => ({ text: text(item.text), image: item.image }))
      .filter((item) => item.text || item.image),
  }))
  const items = groups
    .flatMap((group) => group.items)
    .sort((a, b) => a.text.localeCompare(b.text, props.locale))
  return { groups, items }
})

const wordSearch = computed(() => {
  const content = contentOf('word-search')
  const grid = content && (content.grids[props.locale] ?? Object.values(content.grids)[0])
  if (!content || !grid) return undefined
  const solution = new Set(
    grid.placements.flatMap(({ word, row, col, dRow, dCol }) =>
      [...word].map((_, index) => `${row + dRow * index},${col + dCol * index}`),
    ),
  )
  return { grid, solution, words: content.words.map((word) => text(word.text)).filter(Boolean) }
})

const crossword = computed(() => {
  const content = contentOf('crossword')
  const layout = content && (content.layouts[props.locale] ?? Object.values(content.layouts)[0])
  if (!content || !layout) return undefined
  const cells = new Map<string, { solution: string; number?: number }>()
  for (const placement of layout.placements) {
    ;[...placement.answer].forEach((solution, index) => {
      const key =
        placement.direction === 'across'
          ? `${placement.row},${placement.col + index}`
          : `${placement.row + index},${placement.col}`
      const cell = cells.get(key) ?? { solution }
      if (index === 0) cell.number = placement.number
      cells.set(key, cell)
    })
  }
  const clues = (direction: CrosswordPlacement['direction']) =>
    layout.placements
      .filter((placement) => placement.direction === direction)
      .sort((a, b) => a.number - b.number)
      .map((placement) => ({
        number: placement.number,
        length: placement.answer.length,
        answer: placement.answer,
        text: text(content.entries.find((entry) => entry.id === placement.entryId)?.clue),
      }))
  return { layout, cells, across: clues('across'), down: clues('down') }
})

const cellClass = 'size-7 border border-black text-center align-middle text-sm font-semibold'
const clueHeadingClass =
  'mb-2 border-b-[1.5px] border-black pb-1 text-[13px] font-extrabold tracking-[0.08em] uppercase'
</script>

<template>
  <article class="flex flex-col gap-5 text-black" :lang="locale">
    <!-- Borders, not backgrounds, draw the lines: browsers leave backgrounds out of the paper. -->
    <div
      class="flex items-center justify-between gap-4 border-b-[3px] border-black pb-4 text-xs font-semibold tracking-[0.08em] uppercase"
    >
      <span class="flex items-center gap-2">
        <svg v-if="answers" v-bind="iconAttrs" class="size-5 flex-none">
          <path d="M5 12l5 5 9-10" />
        </svg>
        <!-- eslint-disable vue/no-v-html -- fixed markup from typeIcons.ts -->
        <svg
          v-else
          v-bind="iconAttrs"
          class="size-5 flex-none"
          v-html="typeIcons[activity.type].paths"
        />
        <!-- eslint-enable vue/no-v-html -->
        {{
          answers
            ? label('answersLabel')
            : t(`activityTypes.${activity.type}.label`, {}, { locale })
        }}
      </span>
      <span class="flex flex-none items-center gap-1.5">
        <svg v-bind="iconAttrs" stroke-width="1.8" class="size-4">
          <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" />
        </svg>
        {{ t('app.name') }}
      </span>
    </div>

    <header>
      <h1 class="font-display text-4xl font-extrabold tracking-tight">
        {{ text(activity.title) }}
        <span v-if="answers">{{ text(activity.title) ? '— ' : '' }}{{ label('answers') }}</span>
      </h1>
      <template v-if="!answers">
        <p v-if="text(activity.instructions)" class="mt-2 text-[17px] whitespace-pre-line">
          {{ text(activity.instructions) }}
        </p>
        <div class="mt-5 grid grid-cols-[2fr_1fr] gap-7">
          <p v-for="field in ['name', 'date']" :key="field" class="flex items-end gap-2.5">
            <span class="font-semibold">{{ label(field) }}</span>
            <span class="h-5 flex-1 border-b-[1.5px] border-black" />
          </p>
        </div>
      </template>
    </header>

    <div>
      <!-- Multiple choice -->
      <ol v-if="multipleChoice" class="list-decimal space-y-4 pl-6">
        <li
          v-for="question in multipleChoice.questions"
          :key="question.id"
          class="break-inside-avoid"
        >
          <template v-if="!answers">
            <p class="font-semibold">{{ text(question.prompt) }}</p>
            <img v-if="question.image" :src="question.image" alt="" class="my-2 max-h-40" />
            <ul class="mt-1 space-y-1">
              <li v-for="(option, index) in question.options" :key="option.id">
                ☐ {{ letter(index) }}) {{ text(option.text) }}
              </li>
            </ul>
          </template>
          <template v-else>
            {{
              question.options
                .map((option, index) =>
                  option.correct ? `${letter(index)}) ${text(option.text)}` : '',
                )
                .filter(Boolean)
                .join(', ')
            }}
          </template>
        </li>
      </ol>

      <!-- True or false -->
      <ol v-else-if="trueFalse" class="list-decimal space-y-3 pl-6">
        <li
          v-for="statement in trueFalse.statements"
          :key="statement.id"
          class="break-inside-avoid"
        >
          <template v-if="!answers">
            <div class="flex justify-between gap-6">
              <span>{{ text(statement.text) }}</span>
              <span class="flex-none font-semibold"
                >{{ label('true') }} ☐ &nbsp; {{ label('false') }} ☐</span
              >
            </div>
            <img v-if="statement.image" :src="statement.image" alt="" class="my-2 max-h-40" />
          </template>
          <template v-else>{{ label(statement.answer ? 'true' : 'false') }}</template>
        </li>
      </ol>

      <!-- Matching -->
      <template v-else-if="matching">
        <div v-if="!answers" class="grid grid-cols-2 gap-10">
          <ol class="list-decimal space-y-4 pl-6">
            <li v-for="(pair, index) in matching.pairs" :key="index" class="break-inside-avoid">
              <img v-if="pair.image" :src="pair.image" alt="" class="mb-1 max-h-24" />
              {{ pair.prompt }} <span class="ml-2">(&nbsp;&nbsp;&nbsp;)</span>
            </li>
          </ol>
          <ul class="space-y-4">
            <li v-for="(match, index) in matching.matches" :key="match">
              {{ letter(index) }}) {{ match }}
            </li>
          </ul>
        </div>
        <ol v-else class="list-decimal pl-6">
          <li v-for="(pair, index) in matching.pairs" :key="index">
            {{ letter(matching.matches.indexOf(pair.match)) }}) {{ pair.match }}
          </li>
        </ol>
      </template>

      <!-- Memory: cards to cut out -->
      <template v-else-if="memory">
        <p class="mb-3">{{ label('cutOut') }}</p>
        <div class="grid grid-cols-4 gap-0">
          <template v-for="pair in memory.pairs" :key="pair.id">
            <div
              v-for="(face, side) in [
                pair.first,
                text(pair.second.text) || pair.second.image ? pair.second : pair.first,
              ]"
              :key="side"
              class="flex aspect-square break-inside-avoid flex-col items-center justify-center gap-1 border border-dashed border-black p-2 text-center font-semibold"
            >
              <img v-if="face.image" :src="face.image" alt="" class="max-h-20" />
              <span>{{ text(face.text) }}</span>
            </div>
          </template>
        </div>
      </template>

      <!-- Grouping -->
      <template v-else-if="grouping">
        <template v-if="!answers">
          <ul class="mb-6 flex flex-wrap gap-2">
            <li
              v-for="(item, index) in grouping.items"
              :key="index"
              class="flex items-center gap-2 border border-black px-3 py-1"
            >
              <img v-if="item.image" :src="item.image" alt="" class="max-h-12" />
              {{ item.text }}
            </li>
          </ul>
          <div class="grid grid-cols-2 gap-4">
            <section
              v-for="(group, index) in grouping.groups"
              :key="index"
              class="min-h-40 break-inside-avoid border border-black p-3"
            >
              <h2 class="font-bold">{{ group.name }}</h2>
            </section>
          </div>
        </template>
        <ul v-else class="space-y-1">
          <li v-for="(group, index) in grouping.groups" :key="index">
            <strong>{{ group.name }}:</strong>
            {{ group.items.map((item) => item.text).join(', ') }}
          </li>
        </ul>
      </template>

      <!-- Word search -->
      <template v-else-if="wordSearch">
        <table class="border-collapse">
          <tbody>
            <tr v-for="(letters, row) in wordSearch.grid.rows" :key="row">
              <td
                v-for="(character, col) in letters"
                :key="col"
                :class="[
                  cellClass,
                  answers && wordSearch.solution.has(`${row},${col}`)
                    ? 'bg-neutral-300 [print-color-adjust:exact]'
                    : '',
                ]"
              >
                {{ character }}
              </td>
            </tr>
          </tbody>
        </table>
        <ul v-if="!answers" class="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-semibold">
          <li v-for="word in wordSearch.words" :key="word">{{ word }}</li>
        </ul>
      </template>

      <!-- Crossword -->
      <template v-else-if="crossword">
        <table class="border-separate border-spacing-0">
          <tbody>
            <tr v-for="row in crossword.layout.height" :key="row">
              <template v-for="col in crossword.layout.width" :key="col">
                <td
                  v-if="crossword.cells.has(`${row - 1},${col - 1}`)"
                  :class="[cellClass, 'relative size-8']"
                >
                  <span class="absolute top-0 left-0.5 text-[8px] leading-tight font-normal">
                    {{ crossword.cells.get(`${row - 1},${col - 1}`)?.number }}
                  </span>
                  {{ answers ? crossword.cells.get(`${row - 1},${col - 1}`)?.solution : '' }}
                </td>
                <td v-else class="size-8" />
              </template>
            </tr>
          </tbody>
        </table>
        <!-- The worksheet lists the clues; the answer sheet, the word of each clue. -->
        <div class="mt-6 grid grid-cols-2 gap-8">
          <section v-for="direction in ['across', 'down'] as const" :key="direction">
            <h2 :class="clueHeadingClass">{{ label(direction) }}</h2>
            <ul class="space-y-1">
              <li v-for="clue in crossword[direction]" :key="clue.number">
                <strong>{{ clue.number }}.</strong>
                {{ answers ? clue.answer : `${clue.text} (${clue.length})` }}
              </li>
            </ul>
          </section>
        </div>
      </template>
    </div>

    <footer class="mt-auto flex justify-between gap-4 border-t border-black pt-2.5 text-xs">
      <span>{{ label('footer') }}</span>
      <span>{{ page }}</span>
    </footer>
  </article>
</template>

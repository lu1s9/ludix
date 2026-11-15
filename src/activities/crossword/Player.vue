<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { normalizeWord } from '@/core/generators/words'
import type { Activity, CrosswordDirection, CrosswordPlacement, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

const DIRECTIONS: CrosswordDirection[] = ['across', 'down']

const props = defineProps<{
  activity: Activity<'crossword'>
  locale: Locale
  strings: PlayerStrings
}>()

const layout = computed(() => {
  const { layouts } = props.activity.content
  return layouts[props.locale] ?? Object.values(layouts)[0]
})

const key = (row: number, col: number) => `${row},${col}`

function cellsOf(placement: CrosswordPlacement): string[] {
  return [...placement.answer].map((_, index) =>
    placement.direction === 'across'
      ? key(placement.row, placement.col + index)
      : key(placement.row + index, placement.col),
  )
}

/** Every letter cell: its solution, clue number and the words running through it. */
const cells = computed(() => {
  const map = new Map<
    string,
    { solution: string; number?: number; across?: CrosswordPlacement; down?: CrosswordPlacement }
  >()
  for (const placement of layout.value?.placements ?? []) {
    cellsOf(placement).forEach((cellKey, index) => {
      const cell = map.get(cellKey) ?? { solution: placement.answer[index] }
      cell[placement.direction] = placement
      if (index === 0) cell.number = placement.number
      map.set(cellKey, cell)
    })
  }
  return map
})

const clues = computed(() =>
  DIRECTIONS.map((direction) => ({
    direction,
    title: props.strings[direction],
    items: (layout.value?.placements ?? [])
      .filter((placement) => placement.direction === direction)
      .sort((a, b) => a.number - b.number)
      .map((placement) => {
        const entry = props.activity.content.entries.find((item) => item.id === placement.entryId)
        return { placement, text: entry ? resolveText(entry.clue, props.locale) : '' }
      }),
  })).filter((group) => group.items.length > 0),
)

const board = ref<HTMLElement>()
const letters = ref<Record<string, string>>({})
const active = ref<string>()
const direction = ref<CrosswordDirection>('across')
const checked = ref(false)

function restart() {
  letters.value = {}
  active.value = undefined
  checked.value = false
}

// A new layout is a new puzzle.
watch(() => JSON.stringify(layout.value), restart)

/** The word being filled in: the one through the active cell, in the current direction. */
const activeWord = computed(() => {
  const cell = active.value ? cells.value.get(active.value) : undefined
  return cell?.[direction.value] ?? cell?.across ?? cell?.down
})
const activeCells = computed(() => new Set(activeWord.value ? cellsOf(activeWord.value) : []))
const solved = computed(
  () =>
    cells.value.size > 0 &&
    [...cells.value].every(([cellKey, cell]) => letters.value[cellKey] === cell.solution),
)

function focusCell(cellKey: string | undefined) {
  if (cellKey) board.value?.querySelector<HTMLElement>(`[data-cell="${cellKey}"]`)?.focus()
}

function onFocus(cellKey: string) {
  active.value = cellKey
  // Keep the direction only if a word runs that way through this cell.
  const cell = cells.value.get(cellKey)
  if (cell && !cell[direction.value]) direction.value = cell.across ? 'across' : 'down'
}

/** Clicking the cell that is already active switches between across and down. */
function onPointerDown(cellKey: string) {
  const cell = cells.value.get(cellKey)
  if (active.value === cellKey && cell?.across && cell.down) {
    direction.value = direction.value === 'across' ? 'down' : 'across'
  }
}

function goToClue(placement: CrosswordPlacement) {
  direction.value = placement.direction
  focusCell(key(placement.row, placement.col))
}

/** Moves along the active word by `offset` cells, staying inside it. */
function stepInWord(cellKey: string, offset: number) {
  const word = activeWord.value ? cellsOf(activeWord.value) : []
  focusCell(word[word.indexOf(cellKey) + offset])
}

function onInput(event: Event, cellKey: string) {
  const input = event.target as HTMLInputElement
  // Keep only the last letter typed, so typing over a letter replaces it.
  const letter = normalizeWord(input.value).slice(-1)
  input.value = letter
  letters.value = { ...letters.value, [cellKey]: letter }
  checked.value = false
  if (letter) stepInWord(cellKey, 1)
}

function onKeydown(event: KeyboardEvent, cellKey: string) {
  const [row, col] = cellKey.split(',').map(Number)
  const arrows: Record<string, string> = {
    ArrowUp: key(row - 1, col),
    ArrowDown: key(row + 1, col),
    ArrowLeft: key(row, col - 1),
    ArrowRight: key(row, col + 1),
  }
  if (event.key === 'Backspace' && !letters.value[cellKey]) {
    event.preventDefault()
    stepInWord(cellKey, -1)
  } else if (arrows[event.key]) {
    event.preventDefault()
    if (cells.value.has(arrows[event.key])) {
      direction.value = event.key === 'ArrowUp' || event.key === 'ArrowDown' ? 'down' : 'across'
      focusCell(arrows[event.key])
    }
  }
}

function cellLabel(cellKey: string): string {
  const cell = cells.value.get(cellKey)
  return DIRECTIONS.filter((item) => cell?.[item])
    .map((item) => `${cell?.[item]?.number} ${props.strings[item]}`)
    .join(', ')
}
</script>

<template>
  <div class="cw">
    <p v-if="!layout || cells.size === 0" class="ap-hint">{{ strings.empty }}</p>

    <template v-else>
      <p class="ap-hint">{{ strings.crosswordHint }}</p>
      <div
        ref="board"
        class="cw-board"
        :style="{ gridTemplateColumns: `repeat(${layout.width}, minmax(0, 2.75rem))` }"
      >
        <template v-for="row in layout.height" :key="row">
          <template v-for="col in layout.width" :key="col">
            <label
              v-if="cells.has(key(row - 1, col - 1))"
              class="cw-cell"
              :class="{
                'is-active-word': activeCells.has(key(row - 1, col - 1)),
                'is-wrong':
                  checked &&
                  letters[key(row - 1, col - 1)] !== cells.get(key(row - 1, col - 1))?.solution,
              }"
            >
              <span v-if="cells.get(key(row - 1, col - 1))?.number" class="cw-number">
                {{ cells.get(key(row - 1, col - 1))?.number }}
              </span>
              <svg
                v-if="
                  checked &&
                  letters[key(row - 1, col - 1)] !== cells.get(key(row - 1, col - 1))?.solution
                "
                class="ap-icon cw-mark"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <input
                type="text"
                class="cw-input"
                autocapitalize="characters"
                autocomplete="off"
                autocorrect="off"
                spellcheck="false"
                :data-cell="key(row - 1, col - 1)"
                :aria-label="cellLabel(key(row - 1, col - 1))"
                :value="letters[key(row - 1, col - 1)] ?? ''"
                @focus="onFocus(key(row - 1, col - 1))"
                @pointerdown="onPointerDown(key(row - 1, col - 1))"
                @input="onInput($event, key(row - 1, col - 1))"
                @keydown="onKeydown($event, key(row - 1, col - 1))"
              />
            </label>
            <span v-else class="cw-blank" />
          </template>
        </template>
      </div>

      <div class="cw-clues">
        <section v-for="group in clues" :key="group.direction">
          <h2 class="cw-clues-title">{{ group.title }}</h2>
          <ol class="cw-clue-list">
            <li v-for="item in group.items" :key="item.placement.entryId">
              <button
                type="button"
                class="cw-clue"
                :class="{ 'is-active': activeWord === item.placement }"
                @click="goToClue(item.placement)"
              >
                <strong>{{ item.placement.number }}.</strong> {{ item.text }}
                <span class="cw-length">({{ item.placement.answer.length }})</span>
              </button>
            </li>
          </ol>
        </section>
      </div>

      <div class="ap-feedback" role="status">
        <div v-if="solved" class="ap-final is-compact">
          <div class="ap-confetti" aria-hidden="true"><i v-for="piece in 7" :key="piece" /></div>
          <div class="ap-medal" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path
                d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
              />
            </svg>
          </div>
          <p class="ap-final-title">{{ strings.finalTitle }}</p>
          <p class="ap-score">{{ strings.completed }}</p>
        </div>
        <div v-else-if="checked" class="ap-feedback-card is-wrong">
          <span class="ap-feedback-icon" aria-hidden="true">
            <svg class="ap-icon" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </span>
          <strong class="ap-feedback-title">{{ strings.incorrect }}</strong>
        </div>
      </div>
      <div class="ap-actions">
        <button v-if="!solved" type="button" class="ap-button" @click="checked = true">
          {{ strings.check }}
        </button>
        <button v-else type="button" class="ap-button" @click="restart">
          <svg class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
          </svg>
          {{ strings.retry }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cw-board {
  display: grid;
  gap: 3px;
  justify-content: start;
}

.cw-cell {
  position: relative;
  display: block;
  box-sizing: border-box;
  aspect-ratio: 1;
  border: 2px solid var(--player-muted);
  border-radius: 0.375rem;
  background: var(--player-surface);
}

.cw-cell.is-active-word {
  border-color: var(--player-accent);
  background: var(--player-accent-soft);
}

.cw-cell.is-wrong {
  border-color: var(--player-wrong);
  color: var(--player-wrong-text);
  background: var(--player-wrong-bg);
}

.cw-cell:focus-within {
  z-index: 1;
  outline: 3px solid var(--player-accent);
  outline-offset: 1px;
}

.cw-number {
  position: absolute;
  top: 0;
  left: 2px;
  font-size: 0.5625rem;
  font-weight: 700;
  line-height: 1.2;
  pointer-events: none;
}

/* A wrong letter is not told by its colour alone. */
.cw-mark {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 0.5rem;
  height: 0.5rem;
  stroke-width: 4;
  color: var(--player-wrong);
  pointer-events: none;
}

.cw-input {
  width: 100%;
  height: 100%;
  padding: 0.25rem 0 0;
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  font-size: 1.125rem;
  font-weight: 800;
  text-align: center;
  text-transform: uppercase;
  caret-color: transparent;
}

.cw-input:focus {
  outline: none;
}

.cw-clues {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 0 1.5rem;
  margin-top: 1rem;
}

.cw-clues-title {
  margin: 0 0 0.375rem;
  font-size: 1rem;
  font-weight: 800;
}

.cw-clue-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0 0 0.75rem;
  padding: 0;
  list-style: none;
}

/* A clue is a button too: tall enough for a finger. */
.cw-clue {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 56px;
  padding: 0.5rem 0.75rem;
  border: 2px solid transparent;
  border-radius: 12px;
  color: inherit;
  background: none;
  font: inherit;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.cw-clue.is-active {
  border-color: var(--player-accent);
  background: var(--player-accent-soft);
}

.cw-length {
  color: var(--player-muted);
}
</style>

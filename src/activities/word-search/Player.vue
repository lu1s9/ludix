<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
//
// A word is marked by dragging from its first to its last letter, or by
// tapping (or pressing Enter on) those two letters one after the other.
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { normalizeWord } from '@/core/generators/words'
import type { Activity, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

interface Cell {
  row: number
  col: number
}

const props = defineProps<{
  activity: Activity<'word-search'>
  locale: Locale
  strings: PlayerStrings
}>()

const grid = computed(() => {
  const { grids } = props.activity.content
  return grids[props.locale] ?? Object.values(grids)[0]
})
const size = computed(() => grid.value?.rows.length ?? 0)

/** Each hidden word with the text the author typed, for the word list. */
const targets = computed(() => {
  const written = props.activity.content.words.map((word) => resolveText(word.text, props.locale))
  return (grid.value?.placements ?? []).map((placement) => ({
    ...placement,
    label: written.find((text) => normalizeWord(text) === placement.word) ?? placement.word,
    end: {
      row: placement.row + placement.dRow * (placement.word.length - 1),
      col: placement.col + placement.dCol * (placement.word.length - 1),
    },
  }))
})

const board = ref<HTMLElement>()
/** Indexes into `targets` of the words already found. */
const found = ref<number[]>([])
const anchor = ref<Cell>()
const hover = ref<Cell>()
const focused = ref<Cell>({ row: 0, col: 0 })
let dragging = false

function restart() {
  found.value = []
  anchor.value = undefined
  hover.value = undefined
}

// A new grid is a new game.
watch(() => JSON.stringify(grid.value), restart)

const key = (cell: Cell) => `${cell.row},${cell.col}`
const same = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col

/** Cells from a to b when they share a row, a column or a diagonal. */
function line(a: Cell, b: Cell): Cell[] {
  const rows = b.row - a.row
  const cols = b.col - a.col
  if (rows !== 0 && cols !== 0 && Math.abs(rows) !== Math.abs(cols)) return []
  const length = Math.max(Math.abs(rows), Math.abs(cols))
  return Array.from({ length: length + 1 }, (_, index) => ({
    row: a.row + Math.sign(rows) * index,
    col: a.col + Math.sign(cols) * index,
  }))
}

const foundCells = computed(
  () =>
    new Set(
      found.value.flatMap((index) => line(targets.value[index], targets.value[index].end).map(key)),
    ),
)
const selectedCells = computed(
  () => new Set(anchor.value ? line(anchor.value, hover.value ?? anchor.value).map(key) : []),
)
const finished = computed(
  () => targets.value.length > 0 && found.value.length === targets.value.length,
)

function mark(a: Cell, b: Cell) {
  const index = targets.value.findIndex(
    (target, position) =>
      !found.value.includes(position) &&
      ((same(target, a) && same(target.end, b)) || (same(target, b) && same(target.end, a))),
  )
  if (index !== -1) found.value = [...found.value, index]
  anchor.value = undefined
  hover.value = undefined
}

/** First tap sets the start of the word; the second one closes it. */
function tap(cell: Cell) {
  if (anchor.value && !same(anchor.value, cell)) mark(anchor.value, cell)
  else anchor.value = anchor.value ? undefined : cell
}

function cellAt(event: PointerEvent): Cell | undefined {
  const element = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-cell]')
  if (!(element instanceof HTMLElement) || !board.value?.contains(element)) return undefined
  const [row, col] = (element.dataset.cell ?? '').split(',').map(Number)
  return { row, col }
}

function onPointerDown(event: PointerEvent) {
  const cell = cellAt(event)
  if (!cell || event.button !== 0) return
  board.value?.setPointerCapture(event.pointerId)
  focused.value = cell
  if (anchor.value) {
    tap(cell)
    return
  }
  dragging = true
  anchor.value = cell
  hover.value = cell
}

function onPointerMove(event: PointerEvent) {
  if (dragging) hover.value = cellAt(event) ?? hover.value
}

function onPointerUp() {
  if (!dragging) return
  dragging = false
  // Released on another cell: it was a drag. On the same one: a tap, so the
  // start stays set and waits for the second tap.
  if (anchor.value && hover.value && !same(anchor.value, hover.value)) {
    mark(anchor.value, hover.value)
  }
  hover.value = undefined
}

function onKeydown(event: KeyboardEvent, cell: Cell) {
  const moves: Record<string, [number, number]> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    tap(cell)
  } else if (moves[event.key]) {
    event.preventDefault()
    const [rows, cols] = moves[event.key]
    const next = {
      row: Math.min(size.value - 1, Math.max(0, cell.row + rows)),
      col: Math.min(size.value - 1, Math.max(0, cell.col + cols)),
    }
    focused.value = next
    board.value?.querySelector<HTMLElement>(`[data-cell="${key(next)}"]`)?.focus()
  }
}
</script>

<template>
  <div class="ws">
    <p v-if="!grid || targets.length === 0" class="ap-hint">{{ strings.empty }}</p>

    <template v-else>
      <p class="ap-hint">{{ strings.wordSearchHint }}</p>
      <div
        ref="board"
        class="ws-board"
        :style="{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <template v-for="(letters, row) in grid.rows" :key="row">
          <button
            v-for="(letter, col) in letters"
            :key="col"
            type="button"
            class="ws-cell"
            :class="{
              'is-found': foundCells.has(`${row},${col}`),
              'is-selected': selectedCells.has(`${row},${col}`),
            }"
            :data-cell="`${row},${col}`"
            :tabindex="focused.row === row && focused.col === col ? 0 : -1"
            @keydown="onKeydown($event, { row, col })"
          >
            {{ letter }}
          </button>
        </template>
      </div>

      <p class="ws-count" role="status">
        {{ finished ? strings.completed : strings.found(found.length, targets.length) }}
      </p>
      <ul class="ws-words">
        <li
          v-for="(target, index) in targets"
          :key="index"
          :class="{ 'is-found': found.includes(index) }"
        >
          <svg v-if="found.includes(index)" class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
          {{ target.label }}
        </li>
      </ul>

      <div v-if="finished" class="ap-final is-compact">
        <div class="ap-confetti" aria-hidden="true"><i v-for="piece in 7" :key="piece" /></div>
        <div class="ap-medal" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
          </svg>
        </div>
        <p class="ap-final-title">{{ strings.finalTitle }}</p>
      </div>
      <button v-if="finished" type="button" class="ap-button ws-retry" @click="restart">
        <svg class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
        </svg>
        {{ strings.retry }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.ws-board {
  display: grid;
  gap: 2px;
  box-sizing: border-box;
  max-width: 32rem;
  padding: 6px;
  border-radius: 16px;
  background: var(--player-soft);
  /* Let a finger drag across letters instead of scrolling the page. */
  touch-action: none;
  user-select: none;
}

.ws-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: 0.375rem;
  color: inherit;
  background: var(--player-surface);
  font: inherit;
  font-size: clamp(0.75rem, 2.6vw, 1.125rem);
  font-weight: 800;
  cursor: pointer;
}

/* Drawn over the neighbours, so it also shows on a cell filled with the accent. */
.ws-cell:focus-visible {
  position: relative;
  z-index: 1;
  outline: 3px solid var(--player-accent);
  outline-offset: 1px;
}

.ws-cell.is-found {
  color: var(--player-correct-text);
  background: var(--player-correct-bg);
  box-shadow: inset 0 0 0 2px var(--player-correct);
}

.ws-cell.is-selected {
  color: var(--player-on-accent);
  background: var(--player-accent);
  box-shadow: none;
}

.ws-count {
  margin: 1rem 0 0.625rem;
  font-size: 0.9375rem;
  font-weight: 800;
}

.ws-words {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ws-words li {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  min-height: 40px;
  padding: 0 12px;
  border: 2px solid var(--player-border);
  border-bottom-width: 4px;
  border-radius: 12px;
  font-size: 0.9375rem;
  font-weight: 800;
  overflow-wrap: anywhere;
}

/* Found: crossed out and with a check, not only green. */
.ws-words .is-found {
  border-color: var(--player-correct-bg);
  color: var(--player-correct-text);
  background: var(--player-correct-bg);
  text-decoration: line-through;
}

.ws-retry {
  margin-top: 1rem;
}
</style>

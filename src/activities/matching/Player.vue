<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { shuffled } from '@/core/shuffle'
import type { Activity, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

const WRONG_FLASH_MS = 700

const props = defineProps<{
  activity: Activity<'matching'>
  locale: Locale
  strings: PlayerStrings
}>()

/** Pairs that have something to show on both sides. */
const pairs = computed(() =>
  props.activity.content.pairs
    .map((pair) => ({
      id: pair.id,
      prompt: resolveText(pair.prompt, props.locale),
      image: pair.image,
      match: resolveText(pair.match, props.locale),
    }))
    .filter((pair) => (pair.prompt || pair.image) && pair.match),
)

const rightOrder = ref<string[]>([])
const matchedLeft = ref<string[]>([])
const usedRight = ref<string[]>([])
const selectedLeft = ref<string>()
const selectedRight = ref<string>()
const wrong = ref(false)
const mistakes = ref(0)
let timer: ReturnType<typeof setTimeout> | undefined

function clearSelection() {
  selectedLeft.value = undefined
  selectedRight.value = undefined
  wrong.value = false
}

function restart() {
  clearTimeout(timer)
  rightOrder.value = shuffled(pairs.value.map((pair) => pair.id))
  matchedLeft.value = []
  usedRight.value = []
  mistakes.value = 0
  clearSelection()
}

// Restart when the set of playable pairs changes, not on every keystroke.
watch(() => pairs.value.map((pair) => pair.id).join(), restart, { immediate: true })
onBeforeUnmount(() => clearTimeout(timer))

const rightItems = computed(() =>
  rightOrder.value
    .map((id) => pairs.value.find((pair) => pair.id === id))
    .filter((pair) => pair !== undefined),
)
const finished = computed(
  () => pairs.value.length > 0 && matchedLeft.value.length === pairs.value.length,
)

function tryMatch() {
  const left = pairs.value.find((pair) => pair.id === selectedLeft.value)
  const right = pairs.value.find((pair) => pair.id === selectedRight.value)
  if (!left || !right) return
  // Compared by text, so two pairs that share the same answer both accept it.
  if (left.match === right.match) {
    matchedLeft.value = [...matchedLeft.value, left.id]
    usedRight.value = [...usedRight.value, right.id]
    clearSelection()
  } else {
    mistakes.value++
    wrong.value = true
    timer = setTimeout(clearSelection, WRONG_FLASH_MS)
  }
}

function select(side: 'left' | 'right', id: string) {
  if (wrong.value) return
  const selected = side === 'left' ? selectedLeft : selectedRight
  selected.value = selected.value === id ? undefined : id
  tryMatch()
}
</script>

<template>
  <div class="mt">
    <p v-if="pairs.length === 0" class="ap-hint">{{ strings.empty }}</p>

    <template v-else>
      <p class="ap-hint">{{ strings.matchingHint }}</p>
      <div class="mt-columns">
        <div class="mt-column">
          <button
            v-for="pair in pairs"
            :key="pair.id"
            type="button"
            class="mt-item"
            :class="{
              'is-selected': selectedLeft === pair.id,
              'is-matched': matchedLeft.includes(pair.id),
              'is-wrong': wrong && selectedLeft === pair.id,
            }"
            :disabled="matchedLeft.includes(pair.id)"
            :aria-pressed="selectedLeft === pair.id"
            @click="select('left', pair.id)"
          >
            <img v-if="pair.image" class="mt-image" :src="pair.image" alt="" />
            <span v-if="pair.prompt">{{ pair.prompt }}</span>
          </button>
        </div>
        <div class="mt-column">
          <button
            v-for="pair in rightItems"
            :key="pair.id"
            type="button"
            class="mt-item"
            :class="{
              'is-selected': selectedRight === pair.id,
              'is-matched': usedRight.includes(pair.id),
              'is-wrong': wrong && selectedRight === pair.id,
            }"
            :disabled="usedRight.includes(pair.id)"
            :aria-pressed="selectedRight === pair.id"
            @click="select('right', pair.id)"
          >
            {{ pair.match }}
          </button>
        </div>
      </div>

      <p class="ap-feedback" :class="wrong ? 'is-wrong' : 'is-correct'" role="status">
        <template v-if="wrong">{{ strings.incorrect }}</template>
        <template v-else-if="finished">{{ strings.completed }}</template>
      </p>
      <p class="ap-hint">{{ strings.mistakes(mistakes) }}</p>
      <button v-if="finished" type="button" class="ap-button" @click="restart">
        {{ strings.retry }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.mt-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.mt-column {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.mt-item {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-height: 3rem;
  padding: 0.625rem 0.75rem;
  border: 2px solid var(--player-border);
  border-radius: 0.5rem;
  color: inherit;
  background: var(--player-surface);
  font: inherit;
  font-weight: 600;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.mt-item:focus-visible {
  outline: 2px solid var(--player-accent);
  outline-offset: 2px;
}

.mt-item.is-selected {
  border-color: var(--player-accent);
}

.mt-item.is-matched {
  border-color: var(--player-correct);
  background: var(--player-correct-bg);
  cursor: default;
}

.mt-item.is-wrong {
  border-color: var(--player-wrong);
  background: var(--player-wrong-bg);
}

.mt-image {
  max-width: 100%;
  max-height: 6rem;
  border-radius: 0.375rem;
}
</style>

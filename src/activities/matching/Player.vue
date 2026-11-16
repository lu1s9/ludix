<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { isMatchingPairPlayable } from '@/core/incomplete'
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
    .filter((pair) => isMatchingPairPlayable(pair, props.locale))
    .map((pair) => ({
      id: pair.id,
      prompt: resolveText(pair.prompt, props.locale),
      image: pair.image,
      /** The description of the image, or nothing: the image is then decorative. */
      imageAlt: resolveText(pair.imageAlt ?? {}, props.locale),
      match: resolveText(pair.match, props.locale),
    })),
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
            class="ap-block mt-item"
            :class="{
              'is-selected': selectedLeft === pair.id,
              'is-matched is-correct': matchedLeft.includes(pair.id),
              'is-wrong': wrong && selectedLeft === pair.id,
            }"
            :disabled="matchedLeft.includes(pair.id)"
            :aria-pressed="selectedLeft === pair.id"
            @click="select('left', pair.id)"
          >
            <img v-if="pair.image" class="mt-image" :src="pair.image" :alt="pair.imageAlt" />
            <span
              v-if="
                pair.prompt || matchedLeft.includes(pair.id) || (wrong && selectedLeft === pair.id)
              "
              class="mt-text"
            >
              <svg
                v-if="matchedLeft.includes(pair.id)"
                class="ap-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M5 12l5 5 9-10" />
              </svg>
              <svg
                v-else-if="wrong && selectedLeft === pair.id"
                class="ap-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              {{ pair.prompt }}
            </span>
          </button>
        </div>
        <div class="mt-column">
          <button
            v-for="pair in rightItems"
            :key="pair.id"
            type="button"
            class="ap-block mt-item"
            :class="{
              'is-selected': selectedRight === pair.id,
              'is-matched is-correct': usedRight.includes(pair.id),
              'is-wrong': wrong && selectedRight === pair.id,
            }"
            :disabled="usedRight.includes(pair.id)"
            :aria-pressed="selectedRight === pair.id"
            @click="select('right', pair.id)"
          >
            <span class="mt-text">
              <svg
                v-if="usedRight.includes(pair.id)"
                class="ap-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M5 12l5 5 9-10" />
              </svg>
              <svg
                v-else-if="wrong && selectedRight === pair.id"
                class="ap-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              {{ pair.match }}
            </span>
          </button>
        </div>
      </div>

      <div class="ap-feedback mt-feedback" role="status">
        <div v-if="wrong" class="ap-feedback-card is-wrong">
          <span class="ap-feedback-icon" aria-hidden="true">
            <svg class="ap-icon" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </span>
          <strong class="ap-feedback-title">{{ strings.incorrect }}</strong>
        </div>
        <div v-else-if="finished" class="ap-final is-compact">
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
      </div>
      <div class="ap-counters">
        <p>{{ strings.pairs(matchedLeft.length, pairs.length) }}</p>
        <p>{{ strings.mistakes(mistakes) }}</p>
      </div>
      <button v-if="finished" type="button" class="ap-button" @click="restart">
        <svg class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
        </svg>
        {{ strings.retry }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.mt-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.mt-column {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mt-item {
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  min-height: 104px;
  border-radius: 18px;
  font-weight: 800;
  text-align: center;
}

/* The check or the cross sits before the text, on the same line. */
.mt-text {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
}

/* Keeps the room of the "Incorrect" card, which only shows for an instant. */
.mt-feedback {
  min-height: 64px;
}

.mt-image {
  max-width: 100%;
  max-height: 6rem;
  border-radius: 10px;
}
</style>

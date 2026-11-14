<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { shuffled } from '@/core/shuffle'
import type { Activity, CardFace, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

const FLIP_BACK_MS = 900

const props = defineProps<{
  activity: Activity<'memory'>
  locale: Locale
  strings: PlayerStrings
}>()

const isEmpty = (face: CardFace) => !resolveText(face.text, props.locale) && !face.image

/** Two cards per pair. An empty second face means two copies of the first. */
const cards = computed(() =>
  props.activity.content.pairs
    .filter((pair) => !isEmpty(pair.first))
    .flatMap((pair) =>
      [pair.first, isEmpty(pair.second) ? pair.first : pair.second].map((face, side) => ({
        key: `${pair.id}:${side}`,
        pairId: pair.id,
        text: resolveText(face.text, props.locale),
        image: face.image,
      })),
    ),
)

const order = ref<string[]>([])
/** Keys of the cards currently face up and not yet matched (at most two). */
const flipped = ref<string[]>([])
const matched = ref<string[]>([])
const moves = ref(0)
let timer: ReturnType<typeof setTimeout> | undefined

function restart() {
  clearTimeout(timer)
  order.value = shuffled(cards.value.map((card) => card.key))
  flipped.value = []
  matched.value = []
  moves.value = 0
}

// Restart when the set of cards changes, not on every keystroke.
watch(() => cards.value.map((card) => card.key).join(), restart, { immediate: true })
onBeforeUnmount(() => clearTimeout(timer))

const board = computed(() =>
  order.value
    .map((key) => cards.value.find((card) => card.key === key))
    .filter((card) => card !== undefined),
)
const pairCount = computed(() => cards.value.length / 2)
const finished = computed(() => pairCount.value > 0 && matched.value.length === pairCount.value)

const isFaceUp = (card: { key: string; pairId: string }) =>
  flipped.value.includes(card.key) || matched.value.includes(card.pairId)

function flip(card: { key: string; pairId: string }) {
  if (isFaceUp(card) || flipped.value.length === 2) return
  flipped.value = [...flipped.value, card.key]
  if (flipped.value.length < 2) return

  moves.value++
  const [first, second] = flipped.value.map((key) => cards.value.find((item) => item.key === key))
  if (first && second && first.pairId === second.pairId) {
    matched.value = [...matched.value, first.pairId]
    flipped.value = []
  } else {
    timer = setTimeout(() => (flipped.value = []), FLIP_BACK_MS)
  }
}
</script>

<template>
  <div class="mm">
    <p v-if="cards.length === 0" class="ap-hint">{{ strings.empty }}</p>

    <template v-else>
      <p class="ap-hint">{{ strings.memoryHint }}</p>
      <div class="mm-board">
        <button
          v-for="(card, position) in board"
          :key="card.key"
          type="button"
          class="mm-card"
          :class="{ 'is-up': isFaceUp(card), 'is-matched': matched.includes(card.pairId) }"
          :aria-label="isFaceUp(card) ? undefined : strings.hiddenCard(position + 1)"
          @click="flip(card)"
        >
          <template v-if="isFaceUp(card)">
            <img v-if="card.image" class="mm-image" :src="card.image" :alt="card.text" />
            <span v-if="card.text" class="mm-text">{{ card.text }}</span>
          </template>
          <span v-else class="mm-back" aria-hidden="true">?</span>
        </button>
      </div>

      <p class="ap-feedback is-correct" role="status">
        <template v-if="finished">{{ strings.completed }}</template>
      </p>
      <p class="ap-hint">{{ strings.moves(moves) }}</p>
      <button v-if="finished" type="button" class="ap-button" @click="restart">
        {{ strings.retry }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.mm-board {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
  gap: 0.5rem;
}

.mm-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  aspect-ratio: 1;
  min-width: 0;
  padding: 0.375rem;
  border: 2px solid var(--player-accent);
  border-radius: 0.5rem;
  color: var(--player-on-accent);
  background: var(--player-accent);
  font: inherit;
  font-weight: 600;
  overflow: hidden;
  cursor: pointer;
}

.mm-card:focus-visible {
  outline: 2px solid var(--player-accent);
  outline-offset: 2px;
}

.mm-card.is-up {
  color: var(--player-text);
  background: var(--player-surface);
  cursor: default;
}

.mm-card.is-matched {
  border-color: var(--player-correct);
  background: var(--player-correct-bg);
}

.mm-back {
  font-size: 1.75rem;
}

.mm-image {
  min-height: 0;
  max-width: 100%;
  flex: 1;
  object-fit: contain;
  border-radius: 0.25rem;
}

.mm-text {
  max-width: 100%;
  font-size: 0.875rem;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
</style>

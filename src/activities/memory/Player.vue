<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { isCardFaceEmpty, isMemoryPairPlayable } from '@/core/incomplete'
import { shuffled } from '@/core/shuffle'
import type { Activity, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

const FLIP_BACK_MS = 900

const props = defineProps<{
  activity: Activity<'memory'>
  locale: Locale
  strings: PlayerStrings
}>()

/** Two cards per pair. An empty second face means two copies of the first. */
const cards = computed(() =>
  props.activity.content.pairs
    .filter((pair) => isMemoryPairPlayable(pair, props.locale))
    .flatMap((pair) =>
      [pair.first, isCardFaceEmpty(pair.second, props.locale) ? pair.first : pair.second].map(
        (face, side) => ({
          key: `${pair.id}:${side}`,
          pairId: pair.id,
          text: resolveText(face.text, props.locale),
          image: face.image,
          /** The description of the image; without one, the text of the card as before. */
          imageAlt:
            resolveText(face.imageAlt ?? {}, props.locale) || resolveText(face.text, props.locale),
        }),
      ),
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
            <svg
              v-if="matched.includes(card.pairId)"
              class="ap-icon mm-check"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M5 12l5 5 9-10" />
            </svg>
            <img v-if="card.image" class="mm-image" :src="card.image" :alt="card.imageAlt" />
            <span v-if="card.text" class="mm-text">{{ card.text }}</span>
          </template>
          <span v-else class="mm-back" aria-hidden="true">?</span>
        </button>
      </div>

      <div class="ap-feedback" role="status">
        <div v-if="finished" class="ap-final is-compact">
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
        <p>{{ strings.pairs(matched.length, pairCount) }}</p>
        <p>{{ strings.moves(moves) }}</p>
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
.mm-board {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(4.75rem, 1fr));
  gap: 10px;
}

/* Face down: a block in the accent colour, its bottom edge darkened. */
.mm-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  box-sizing: border-box;
  aspect-ratio: 1;
  min-width: 0;
  padding: 0.25rem;
  border: 2px solid var(--player-accent);
  border-bottom: 5px solid rgb(0 0 0 / 0.3);
  border-radius: 14px;
  color: var(--player-on-accent);
  background: var(--player-accent);
  font: inherit;
  font-weight: 800;
  overflow: hidden;
  cursor: pointer;
}

.mm-card.is-up {
  border-bottom-color: var(--player-accent);
  color: var(--player-text);
  background: var(--player-surface);
  cursor: default;
}

.mm-card.is-matched {
  border-color: var(--player-correct);
  color: var(--player-correct-text);
  background: var(--player-correct-bg);
}

.mm-back {
  font-size: 1.5rem;
}

/* A found pair is not told by its colour alone. */
.mm-check {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 0.875rem;
  height: 0.875rem;
  color: var(--player-correct);
}

.mm-image {
  min-height: 0;
  max-width: 100%;
  flex: 1;
  object-fit: contain;
  border-radius: 8px;
}

.mm-text {
  max-width: 100%;
  font-size: 0.9375rem;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
</style>

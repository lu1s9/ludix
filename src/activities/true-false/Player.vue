<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { shuffled } from '@/core/shuffle'
import type { Activity, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

const props = defineProps<{
  activity: Activity<'true-false'>
  locale: Locale
  strings: PlayerStrings
}>()

const order = ref<string[]>([])
const index = ref(0)
/** The player's answer to the current statement, once given. */
const answer = ref<boolean>()
const score = ref(0)
const finished = ref(false)

function restart() {
  const ids = props.activity.content.statements.map((statement) => statement.id)
  order.value = props.activity.content.shuffle ? shuffled(ids) : ids
  index.value = 0
  answer.value = undefined
  score.value = 0
  finished.value = false
}

// Restart when statements are added, removed or reordered, not on text edits.
const structure = computed(() =>
  JSON.stringify([
    props.activity.content.shuffle,
    props.activity.content.statements.map((statement) => statement.id),
  ]),
)
watch(structure, restart, { immediate: true })

const total = computed(() => order.value.length)
const statement = computed(() =>
  props.activity.content.statements.find((item) => item.id === order.value[index.value]),
)
const answered = computed(() => answer.value !== undefined)
const answeredCorrectly = computed(() => answer.value === statement.value?.answer)
const isLast = computed(() => index.value === total.value - 1)

function choose(value: boolean) {
  if (answered.value) return
  answer.value = value
  if (answeredCorrectly.value) score.value++
}

function next() {
  if (isLast.value) {
    finished.value = true
  } else {
    index.value++
    answer.value = undefined
  }
}
</script>

<template>
  <div class="tf">
    <p v-if="total === 0 || !statement" class="ap-hint">{{ strings.empty }}</p>

    <div v-else-if="finished">
      <p class="ap-score" role="status">{{ strings.score(score, total) }}</p>
      <button type="button" class="ap-button" @click="restart">{{ strings.retry }}</button>
    </div>

    <div v-else>
      <p class="ap-hint">{{ strings.progress(index + 1, total) }}</p>
      <p class="tf-statement">{{ resolveText(statement.text, locale) }}</p>
      <img v-if="statement.image" class="ap-image" :src="statement.image" alt="" />

      <div class="tf-choices">
        <button
          v-for="value in [true, false]"
          :key="String(value)"
          type="button"
          class="tf-choice"
          :class="{
            'is-correct': answered && statement.answer === value,
            'is-wrong': answered && answer === value && statement.answer !== value,
          }"
          :disabled="answered"
          :aria-pressed="answer === value"
          @click="choose(value)"
        >
          {{ value ? strings.trueLabel : strings.falseLabel }}
          <span v-if="answered && statement.answer === value" aria-hidden="true">✓</span>
          <span v-else-if="answered && answer === value" aria-hidden="true">✗</span>
        </button>
      </div>

      <p class="ap-feedback" :class="answeredCorrectly ? 'is-correct' : 'is-wrong'" role="status">
        <template v-if="answered">
          {{ answeredCorrectly ? strings.correct : strings.incorrect }}
        </template>
      </p>

      <button v-if="answered" type="button" class="ap-button" @click="next">
        {{ isLast ? strings.finish : strings.next }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.tf-statement {
  margin: 0 0 0.75rem;
  font-size: 1.125rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.tf-choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.tf-choice {
  padding: 0.875rem 1rem;
  border: 2px solid var(--player-border);
  border-radius: 0.5rem;
  color: inherit;
  background: var(--player-surface);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.tf-choice:hover:enabled {
  border-color: var(--player-accent);
}

.tf-choice:focus-visible {
  outline: 2px solid var(--player-accent);
  outline-offset: 2px;
}

.tf-choice:disabled {
  cursor: default;
}

.tf-choice.is-correct {
  border-color: var(--player-correct);
  background: var(--player-correct-bg);
}

.tf-choice.is-wrong {
  border-color: var(--player-wrong);
  background: var(--player-wrong-bg);
}
</style>

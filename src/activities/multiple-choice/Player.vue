<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles,
// so this component can be bundled alone into an exported HTML file.
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import type { Activity, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

const props = defineProps<{
  activity: Activity<'multiple-choice'>
  locale: Locale
  strings: PlayerStrings
}>()

const questionOrder = ref<string[]>([])
const optionOrder = ref<Record<string, string[]>>({})
const index = ref(0)
const selected = ref<string[]>([])
const checked = ref(false)
const score = ref(0)
const finished = ref(false)

function shuffled<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function restart() {
  const { questions, shuffle } = props.activity.content
  const arrange = <T,>(items: T[]) => (shuffle ? shuffled(items) : items)
  questionOrder.value = arrange(questions.map((question) => question.id))
  optionOrder.value = Object.fromEntries(
    questions.map((question) => [
      question.id,
      arrange(question.options.map((option) => option.id)),
    ]),
  )
  index.value = 0
  selected.value = []
  checked.value = false
  score.value = 0
  finished.value = false
}

// Restart when questions or options are added, removed or reordered, but not
// on text edits, so the live preview stays put while the author types.
const structure = computed(() =>
  JSON.stringify([
    props.activity.content.shuffle,
    props.activity.content.questions.map((question) => [
      question.id,
      question.options.map((option) => option.id),
    ]),
  ]),
)
watch(structure, restart, { immediate: true })

const total = computed(() => questionOrder.value.length)

const question = computed(() => {
  const found = props.activity.content.questions.find(
    (item) => item.id === questionOrder.value[index.value],
  )
  if (!found) return undefined
  const order = optionOrder.value[found.id] ?? []
  const options = order
    .map((id) => found.options.find((option) => option.id === id))
    .filter((option) => option !== undefined)
  return { ...found, options }
})

const correctIds = computed(
  () => question.value?.options.filter((option) => option.correct).map((option) => option.id) ?? [],
)
const allowsMany = computed(() => correctIds.value.length > 1)
const answeredCorrectly = computed(
  () =>
    selected.value.length === correctIds.value.length &&
    selected.value.every((id) => correctIds.value.includes(id)),
)
const isLast = computed(() => index.value === total.value - 1)

function toggle(optionId: string) {
  if (checked.value) return
  if (!allowsMany.value) {
    selected.value = [optionId]
  } else if (selected.value.includes(optionId)) {
    selected.value = selected.value.filter((id) => id !== optionId)
  } else {
    selected.value = [...selected.value, optionId]
  }
}

function advance() {
  if (!checked.value) {
    checked.value = true
    if (answeredCorrectly.value) score.value++
  } else if (isLast.value) {
    finished.value = true
  } else {
    index.value++
    selected.value = []
    checked.value = false
  }
}
</script>

<template>
  <div class="mc">
    <p v-if="total === 0 || !question" class="mc-hint">{{ strings.empty }}</p>

    <div v-else-if="finished" class="mc-result">
      <p class="mc-score" role="status">{{ strings.score(score, total) }}</p>
      <button type="button" class="mc-button" @click="restart">{{ strings.retry }}</button>
    </div>

    <form v-else @submit.prevent="advance">
      <p class="mc-progress">{{ strings.progress(index + 1, total) }}</p>
      <fieldset class="mc-question">
        <legend class="mc-prompt">{{ resolveText(question.prompt, locale) }}</legend>
        <img v-if="question.image" class="mc-image" :src="question.image" alt="" />
        <p class="mc-hint">{{ allowsMany ? strings.chooseMany : strings.chooseOne }}</p>

        <label
          v-for="option in question.options"
          :key="option.id"
          class="mc-option"
          :class="{
            'is-selected': selected.includes(option.id),
            'is-correct': checked && option.correct,
            'is-wrong': checked && !option.correct && selected.includes(option.id),
          }"
        >
          <input
            :type="allowsMany ? 'checkbox' : 'radio'"
            :name="question.id"
            :checked="selected.includes(option.id)"
            :disabled="checked"
            @change="toggle(option.id)"
          />
          <span class="mc-option-text">{{ resolveText(option.text, locale) }}</span>
          <span v-if="checked && option.correct" class="mc-mark" aria-hidden="true">✓</span>
          <span
            v-else-if="checked && selected.includes(option.id)"
            class="mc-mark"
            aria-hidden="true"
            >✗</span
          >
        </label>
      </fieldset>

      <p class="mc-feedback" :class="answeredCorrectly ? 'is-correct' : 'is-wrong'" role="status">
        <template v-if="checked">
          {{ answeredCorrectly ? strings.correct : strings.incorrect }}
        </template>
      </p>

      <button type="submit" class="mc-button" :disabled="!checked && selected.length === 0">
        {{ !checked ? strings.check : isLast ? strings.finish : strings.next }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.mc-progress,
.mc-hint {
  margin: 0 0 0.75rem;
  color: var(--player-muted, #475569);
  font-size: 0.875rem;
}

.mc-question {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.mc-prompt {
  padding: 0;
  margin-bottom: 0.75rem;
  font-size: 1.125rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.mc-image {
  display: block;
  max-width: 100%;
  max-height: 18rem;
  margin: 0 0 0.75rem;
  border-radius: 0.5rem;
}

.mc-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
  padding: 0.75rem 1rem;
  border: 2px solid var(--player-border, #cbd5e1);
  border-radius: 0.5rem;
  cursor: pointer;
}

.mc-option:focus-within {
  outline: 2px solid var(--player-accent, #4f46e5);
  outline-offset: 2px;
}

.mc-option input {
  flex: none;
  width: 1.125rem;
  height: 1.125rem;
  margin: 0;
  accent-color: var(--player-accent, #4f46e5);
}

.mc-option-text {
  flex: 1;
  overflow-wrap: anywhere;
}

.mc-option.is-selected {
  border-color: var(--player-accent, #4f46e5);
}

.mc-option.is-correct {
  border-color: var(--player-correct, #15803d);
  background: var(--player-correct-bg, #dcfce7);
}

.mc-option.is-wrong {
  border-color: var(--player-wrong, #b91c1c);
  background: var(--player-wrong-bg, #fee2e2);
}

.mc-option.is-correct,
.mc-option.is-wrong {
  cursor: default;
}

.mc-mark {
  flex: none;
  font-weight: 700;
}

.mc-feedback {
  min-height: 1.5rem;
  margin: 0.75rem 0;
  font-weight: 600;
}

.mc-feedback.is-correct {
  color: var(--player-correct, #15803d);
}

.mc-feedback.is-wrong {
  color: var(--player-wrong, #b91c1c);
}

.mc-score {
  margin: 0 0 1rem;
  font-size: 1.25rem;
  font-weight: 700;
}

.mc-button {
  padding: 0.625rem 1.25rem;
  border: 0;
  border-radius: 0.5rem;
  color: #fff;
  background: var(--player-accent, #4f46e5);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.mc-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.mc-button:focus-visible {
  outline: 2px solid var(--player-accent, #4f46e5);
  outline-offset: 2px;
}
</style>

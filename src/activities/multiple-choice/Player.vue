<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles,
// so this component can be bundled alone into an exported HTML file.
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { isQuestionPlayable } from '@/core/incomplete'
import { shuffled } from '@/core/shuffle'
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
/** Whether each question already checked was answered right, in the order played. */
const results = ref<boolean[]>([])
const finished = ref(false)

function restart() {
  const { shuffle } = props.activity.content
  // A question with nothing to ask or to choose from is left out.
  const questions = props.activity.content.questions.filter((question) =>
    isQuestionPlayable(question, props.locale),
  )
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
  results.value = []
  finished.value = false
}

// Restart when questions or options are added, removed or reordered, or when
// a question starts or stops being playable, but not on other text edits, so
// the live preview stays put while the author types.
const structure = computed(() =>
  JSON.stringify([
    props.activity.content.shuffle,
    props.activity.content.questions.map((question) => [
      question.id,
      isQuestionPlayable(question, props.locale),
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
  // An option nobody wrote is left out, like a question with nothing to ask.
  const options = order
    .map((id) => found.options.find((option) => option.id === id))
    .filter((option) => option !== undefined)
    .filter((option) => resolveText(option.text, props.locale))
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
    results.value = [...results.value, answeredCorrectly.value]
  } else if (isLast.value) {
    finished.value = true
  } else {
    index.value++
    selected.value = []
    checked.value = false
  }
}

/** Options are lettered A, B, C… in the order they are shown. */
const letter = (position: number) => String.fromCharCode(65 + position)
</script>

<template>
  <div class="mc">
    <p v-if="total === 0 || !question" class="ap-hint">{{ strings.empty }}</p>

    <div v-else-if="finished" class="ap-final">
      <div class="ap-confetti" aria-hidden="true"><i v-for="piece in 7" :key="piece" /></div>
      <div class="ap-medal" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
        </svg>
      </div>
      <h2 class="ap-final-title">{{ strings.finalTitle }}</h2>
      <p class="ap-score" role="status">{{ strings.score(score, total) }}</p>
      <ol class="ap-final-marks">
        <li
          v-for="(right, position) in results"
          :key="position"
          :class="right ? 'is-correct' : 'is-wrong'"
        >
          <svg class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path :d="right ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6L6 18'" />
          </svg>
          <span class="ap-sr">{{ strings.questionResult(position + 1, right) }}</span>
        </li>
      </ol>
      <button type="button" class="ap-button" @click="restart">
        <svg class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
        </svg>
        {{ strings.retry }}
      </button>
    </div>

    <form v-else @submit.prevent="advance">
      <p class="ap-hint">{{ strings.progress(index + 1, total) }}</p>
      <div class="ap-progress" aria-hidden="true">
        <span
          v-for="(id, position) in questionOrder"
          :key="id"
          :class="{
            'is-correct': position < index && results[position],
            'is-wrong': position < index && !results[position],
            'is-current': position === index,
          }"
        />
      </div>
      <fieldset class="mc-question">
        <legend class="mc-prompt">{{ resolveText(question.prompt, locale) }}</legend>
        <img
          v-if="question.image"
          class="ap-image"
          :src="question.image"
          :alt="resolveText(question.imageAlt ?? {}, locale)"
        />
        <p class="ap-hint">{{ allowsMany ? strings.chooseMany : strings.chooseOne }}</p>

        <label
          v-for="(option, position) in question.options"
          :key="option.id"
          class="ap-block mc-option"
          :class="{
            'is-selected': selected.includes(option.id),
            'is-correct': checked && option.correct,
            'is-wrong': checked && !option.correct && selected.includes(option.id),
            'is-locked': checked && !option.correct && !selected.includes(option.id),
          }"
        >
          <input
            :type="allowsMany ? 'checkbox' : 'radio'"
            :name="question.id"
            :checked="selected.includes(option.id)"
            :disabled="checked"
            @change="toggle(option.id)"
          />
          <span class="ap-badge" aria-hidden="true">
            <svg v-if="checked && option.correct" class="ap-icon" viewBox="0 0 24 24">
              <path d="M5 12l5 5 9-10" />
            </svg>
            <svg
              v-else-if="checked && selected.includes(option.id)"
              class="ap-icon"
              viewBox="0 0 24 24"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            <template v-else>{{ letter(position) }}</template>
          </span>
          <span class="mc-option-text">{{ resolveText(option.text, locale) }}</span>
          <span v-if="checked && option.correct" class="ap-tag">{{ strings.correctAnswer }}</span>
          <span v-else-if="checked && selected.includes(option.id)" class="ap-tag">
            {{ strings.yourAnswer }}
          </span>
        </label>
      </fieldset>

      <div class="ap-feedback" role="status">
        <div
          v-if="checked"
          class="ap-feedback-card"
          :class="answeredCorrectly ? 'is-correct' : 'is-wrong'"
        >
          <span class="ap-feedback-icon" aria-hidden="true">
            <svg class="ap-icon" viewBox="0 0 24 24">
              <path :d="answeredCorrectly ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6L6 18'" />
            </svg>
          </span>
          <span>
            <strong class="ap-feedback-title">
              {{ answeredCorrectly ? strings.correct : strings.incorrect }}
            </strong>
            <span class="ap-feedback-sub">
              {{ answeredCorrectly ? strings.correctSub : strings.incorrectSub }}
            </span>
          </span>
        </div>
      </div>

      <button type="submit" class="ap-button" :disabled="!checked && selected.length === 0">
        {{ !checked ? strings.check : isLast ? strings.finish : strings.next }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.mc-question {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.mc-prompt {
  padding: 0;
  margin-bottom: 0.75rem;
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.mc-option {
  position: relative;
  margin-bottom: 10px;
}

/* The radio or checkbox stays, for the keyboard; the block shows its state. */
.mc-option input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
}

.mc-option:focus-within {
  outline: 3px solid var(--player-accent, #4f46e5);
  outline-offset: 3px;
}

.mc-option-text {
  flex: 1;
  min-width: 0;
}
</style>

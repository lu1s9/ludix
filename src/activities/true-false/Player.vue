<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { isStatementPlayable } from '@/core/incomplete'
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
/** Whether each statement already answered was answered right, in the order played. */
const results = ref<boolean[]>([])
const finished = ref(false)

function restart() {
  // A statement with neither text nor image is left out.
  const ids = props.activity.content.statements
    .filter((statement) => isStatementPlayable(statement, props.locale))
    .map((statement) => statement.id)
  order.value = props.activity.content.shuffle ? shuffled(ids) : ids
  index.value = 0
  answer.value = undefined
  score.value = 0
  results.value = []
  finished.value = false
}

// Restart when statements are added, removed or reordered, or when one starts
// or stops being playable, not on other text edits.
const structure = computed(() =>
  JSON.stringify([
    props.activity.content.shuffle,
    props.activity.content.statements.map((statement) => [
      statement.id,
      isStatementPlayable(statement, props.locale),
    ]),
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
  results.value = [...results.value, answeredCorrectly.value]
}

/**
 * The mark on a choice. Before answering: a check on "True", a cross on
 * "False". Once answered a check always means right and a cross wrong, so the
 * right choice takes the check and a wrong pick the cross.
 */
function showsCheck(value: boolean): boolean {
  if (!answered.value) return value
  if (statement.value?.answer === value) return true
  return answer.value === value ? false : value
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

    <div v-else>
      <p class="ap-hint">{{ strings.progress(index + 1, total) }}</p>
      <div class="ap-progress" aria-hidden="true">
        <span
          v-for="(id, position) in order"
          :key="id"
          :class="{
            'is-correct': position < index && results[position],
            'is-wrong': position < index && !results[position],
            'is-current': position === index,
          }"
        />
      </div>
      <p class="tf-statement">{{ resolveText(statement.text, locale) }}</p>
      <img
        v-if="statement.image"
        class="ap-image"
        :src="statement.image"
        :alt="resolveText(statement.imageAlt ?? {}, locale)"
      />

      <div class="tf-choices">
        <button
          v-for="value in [true, false]"
          :key="String(value)"
          type="button"
          class="ap-block tf-choice"
          :class="{
            'is-correct': answered && statement.answer === value,
            'is-wrong': answered && answer === value && statement.answer !== value,
            'is-locked': answered && answer !== value && statement.answer !== value,
          }"
          :disabled="answered"
          :aria-pressed="answer === value"
          @click="choose(value)"
        >
          <span class="ap-badge is-round" aria-hidden="true">
            <svg class="ap-icon" viewBox="0 0 24 24">
              <path :d="showsCheck(value) ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6L6 18'" />
            </svg>
          </span>
          {{ value ? strings.trueLabel : strings.falseLabel }}
          <span v-if="answered && statement.answer === value" class="ap-tag">
            {{ strings.correctAnswer }}
          </span>
          <span v-else-if="answered && answer === value" class="ap-tag">
            {{ strings.yourAnswer }}
          </span>
        </button>
      </div>

      <div class="ap-feedback" role="status">
        <div
          v-if="answered"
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

      <button v-if="answered" type="button" class="ap-button" @click="next">
        {{ isLast ? strings.finish : strings.next }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.tf-statement {
  margin: 0 0 0.75rem;
  padding: 1.5rem;
  border: 2px solid var(--player-border);
  border-bottom-width: 6px;
  border-radius: 24px;
  background: var(--player-soft);
  font-size: 1.625rem;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  overflow-wrap: anywhere;
}

.tf-choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.tf-choice {
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  min-height: 120px;
  border-radius: 22px;
  font-size: 1.25rem;
  font-weight: 800;
  text-align: center;
}
</style>

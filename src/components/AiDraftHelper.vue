<script setup lang="ts">
// Zero-cost AI draft helper: builds a ready-to-copy prompt for any AI assistant
// and imports the pasted tabular answer straight through Ludix's CSV importer.
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { importRows, type ImportResult } from '@/activities/csvImport'
import { buildAiPrompt, defaultAiCount, maxAiCount } from '@/core/aiPrompt'
import { parseCsv } from '@/core/csv'
import type { Activity, Locale } from '@/core/types'
import {
  checkboxClass,
  checkLabelClass,
  fieldLabelClass,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './editorStyles'

const props = defineProps<{
  activity: Activity
  locale: Locale
}>()

const { t } = useI18n()

const topic = ref('')
const grade = ref('')
const count = ref(defaultAiCount(props.activity.type))
const copied = ref(false)
const pasted = ref('')
const hasHeader = ref(false)
const result = ref<ImportResult>()

const maxCount = computed(() => maxAiCount(props.activity.type))

const prompt = computed(() =>
  topic.value.trim()
    ? buildAiPrompt({
        type: props.activity.type,
        topic: topic.value,
        grade: grade.value,
        count: count.value,
        locale: props.locale,
      })
    : '',
)

async function copyPrompt() {
  if (!prompt.value) return
  try {
    await navigator.clipboard.writeText(prompt.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2500)
  } catch {
    // Clipboard can be denied; user can still copy from the preview details box.
  }
}

function importAnswer() {
  // Strip optional markdown code fences if the user copied them with the table.
  const cleaned = pasted.value
    .trim()
    .replace(/^```[^\n]*\n?/, '')
    .replace(/\n?```$/, '')
  const rows = parseCsv(cleaned)
  if (hasHeader.value) rows.shift()
  result.value = importRows(
    props.activity.type,
    props.activity.content as never,
    rows,
    props.locale,
  )
  if (result.value.added > 0) pasted.value = ''
}
</script>

<template>
  <div
    role="group"
    :aria-label="t('aiDraft.title')"
    class="space-y-4 rounded-row border border-line bg-white p-4"
  >
    <p class="text-sm text-ink-muted">{{ t('aiDraft.intro') }}</p>

    <!-- Paso 1: Generar y copiar el prompt -->
    <div class="space-y-3 rounded-row border border-line bg-paper p-3.5">
      <p class="text-xs font-bold tracking-wide text-brand-ink uppercase">
        {{ t('aiDraft.step1') }}
      </p>
      <div class="grid gap-3 sm:grid-cols-[1fr_11rem_6.5rem]">
        <label class="block">
          <span :class="fieldLabelClass">{{ t('aiDraft.topicLabel') }}</span>
          <input
            v-model="topic"
            type="text"
            :class="[inputClass, 'mt-1 text-sm']"
            :placeholder="t('aiDraft.topicPlaceholder')"
          />
        </label>
        <label class="block">
          <span :class="fieldLabelClass">{{ t('aiDraft.gradeLabel') }}</span>
          <input
            v-model="grade"
            type="text"
            :class="[inputClass, 'mt-1 text-sm']"
            :placeholder="t('aiDraft.gradePlaceholder')"
          />
        </label>
        <label class="block">
          <span :class="fieldLabelClass">{{ t('aiDraft.countLabel') }}</span>
          <input
            v-model.number="count"
            type="number"
            min="1"
            :max="maxCount"
            :class="[inputClass, 'mt-1 text-sm']"
          />
        </label>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button type="button" :class="secondaryButtonClass" :disabled="!prompt" @click="copyPrompt">
          {{ copied ? t('aiDraft.copied') : t('aiDraft.copyPrompt') }}
        </button>
        <span class="text-xs text-ink-muted">{{ t('aiDraft.pasteInAiHint') }}</span>
      </div>

      <details v-if="prompt" class="text-xs text-ink-muted">
        <summary class="cursor-pointer font-semibold text-ink underline underline-offset-4">
          {{ t('aiDraft.previewPrompt') }}
        </summary>
        <pre
          class="mt-2 overflow-x-auto rounded-btn border border-line bg-white p-3 font-mono text-xs whitespace-pre-wrap text-ink"
          >{{ prompt }}</pre>
      </details>
    </div>

    <!-- Paso 2: Pegar la respuesta e importar -->
    <div class="space-y-3">
      <p class="text-xs font-bold tracking-wide text-brand-ink uppercase">
        {{ t('aiDraft.step2') }}
      </p>
      <label class="block">
        <span :class="fieldLabelClass">{{ t('aiDraft.responseLabel') }}</span>
        <textarea
          v-model="pasted"
          rows="4"
          :class="[inputClass, 'mt-1 font-mono text-sm']"
          :placeholder="t(`csv.example.${activity.type}`)"
        />
      </label>
      <label :class="checkLabelClass">
        <input v-model="hasHeader" type="checkbox" :class="checkboxClass" />
        <span>{{ t('csv.hasHeader') }}</span>
      </label>
      <button
        type="button"
        :class="primaryButtonClass"
        :disabled="!pasted.trim()"
        @click="importAnswer"
      >
        {{ t('aiDraft.import') }}
      </button>
      <p
        v-if="result"
        class="text-sm font-medium"
        :class="result.added ? 'text-ink' : 'text-warn'"
        role="status"
      >
        {{ t('csv.added', result.added) }}
        <template v-if="result.skipped">{{ t('csv.skipped', result.skipped) }}</template>
        <template v-if="result.leftOut">
          {{ t('csv.leftOut', { names: result.leftOut.join(', ') }, result.leftOut.length) }}
        </template>
      </p>
    </div>
  </div>
</template>

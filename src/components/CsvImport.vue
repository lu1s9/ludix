<script setup lang="ts">
// Adds items to an activity from spreadsheet rows: a CSV file, or cells
// copied from a spreadsheet and pasted here.
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { importRows, type ImportResult } from '@/activities/csvImport'
import { decodeText, parseCsv } from '@/core/csv'
import type { Activity, Locale } from '@/core/types'
import {
  checkboxClass,
  checkLabelClass,
  fieldLabelClass,
  fileLabelFocusClass,
  inputClass,
  linkButtonClass,
  primaryButtonClass,
} from './editorStyles'

const props = defineProps<{
  activity: Activity
  /** Language the imported texts are written in. */
  locale: Locale
}>()
const { t } = useI18n()

const text = ref('')
const hasHeader = ref(false)
const result = ref<ImportResult>()

async function readFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) text.value = decodeText(await file.arrayBuffer())
  input.value = ''
}

function run() {
  const rows = parseCsv(text.value)
  if (hasHeader.value) rows.shift()
  // The content object is shared with the editor, which updates as items are added.
  result.value = importRows(
    props.activity.type,
    props.activity.content as never,
    rows,
    props.locale,
  )
  if (result.value.added > 0) text.value = ''
}
</script>

<template>
  <div
    role="group"
    :aria-label="t('csv.title')"
    class="space-y-3 rounded-row border border-line bg-white p-4"
  >
    <p class="text-sm text-ink-muted">{{ t('csv.intro') }}</p>
    <p class="text-sm">
      <span class="font-semibold">{{ t('csv.columnsLabel') }}</span>
      {{ t(`csv.columns.${activity.type}`) }}
    </p>
    <label class="block">
      <span :class="fieldLabelClass">{{ t('csv.paste') }}</span>
      <textarea
        v-model="text"
        rows="5"
        :class="[inputClass, 'mt-1 font-mono text-sm']"
        :placeholder="t(`csv.example.${activity.type}`)"
      />
    </label>
    <div>
      <label :class="[linkButtonClass, fileLabelFocusClass]">
        {{ t('csv.chooseFile') }}
        <input type="file" accept=".csv,.tsv,.txt,text/csv" class="sr-only" @change="readFile" />
      </label>
    </div>
    <label :class="checkLabelClass">
      <input v-model="hasHeader" type="checkbox" :class="checkboxClass" />
      <span>{{ t('csv.hasHeader') }}</span>
    </label>
    <button type="button" :class="primaryButtonClass" :disabled="!text.trim()" @click="run">
      {{ t('csv.import') }}
    </button>
    <p
      v-if="result"
      class="text-sm font-medium"
      :class="result.added ? 'text-ink' : 'text-warn'"
      role="status"
    >
      {{ t('csv.added', result.added) }}
      <template v-if="result.skipped">{{ t('csv.skipped', result.skipped) }}</template>
      <!-- Exactly which rows did not fit, so they can go in another activity. -->
      <template v-if="result.leftOut">
        {{ t('csv.leftOut', { names: result.leftOut.join(', ') }, result.leftOut.length) }}
      </template>
    </p>
  </div>
</template>

<script setup lang="ts">
// Adds items to an activity from spreadsheet rows: a CSV file, or cells
// copied from a spreadsheet and pasted here.
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { importRows, type ImportResult } from '@/activities/csvImport'
import { decodeText, parseCsv } from '@/core/csv'
import type { Activity, Locale } from '@/core/types'
import { cardClass, checkboxClass, inputClass, linkButtonClass } from './editorStyles'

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
  <details :class="cardClass">
    <summary class="cursor-pointer font-semibold">{{ t('csv.title') }}</summary>
    <div class="mt-3 space-y-3">
      <p class="text-sm text-slate-600">{{ t('csv.intro') }}</p>
      <p class="text-sm">
        <span class="font-medium">{{ t('csv.columnsLabel') }}</span>
        {{ t(`csv.columns.${activity.type}`) }}
      </p>
      <label class="block">
        <span class="text-sm font-medium">{{ t('csv.paste') }}</span>
        <textarea
          v-model="text"
          rows="5"
          :class="[inputClass, 'mt-1 font-mono text-sm']"
          :placeholder="t(`csv.example.${activity.type}`)"
        />
      </label>
      <label :class="[linkButtonClass, 'inline-block cursor-pointer focus-within:underline']">
        {{ t('csv.chooseFile') }}
        <input type="file" accept=".csv,.tsv,.txt,text/csv" class="sr-only" @change="readFile" />
      </label>
      <label class="flex items-center gap-2">
        <input v-model="hasHeader" type="checkbox" :class="checkboxClass" />
        <span>{{ t('csv.hasHeader') }}</span>
      </label>
      <button
        type="button"
        class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!text.trim()"
        @click="run"
      >
        {{ t('csv.import') }}
      </button>
      <p
        v-if="result"
        class="text-sm"
        :class="result.added ? 'text-green-700' : 'text-amber-800'"
        role="status"
      >
        {{ t('csv.added', result.added) }}
        <template v-if="result.skipped">{{ t('csv.skipped', result.skipped) }}</template>
      </p>
    </div>
  </details>
</template>

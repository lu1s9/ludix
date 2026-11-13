<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { buildActivityHtml, buildEmbedCode, exportFileName, fetchPlayerAssets } from '@/core/export'
import type { Activity } from '@/core/types'

const props = defineProps<{ activity: Activity }>()
const { t } = useI18n()

const downloadState = ref<'idle' | 'working' | 'error'>('idle')
const embedOpen = ref(false)
const hostedUrl = ref('')
const copied = ref(false)

const embedCode = computed(() =>
  buildEmbedCode(hostedUrl.value || t('export.urlPlaceholder'), props.activity.title),
)

async function download() {
  downloadState.value = 'working'
  try {
    const player = await fetchPlayerAssets(props.activity.type, import.meta.env.BASE_URL)
    // A plain copy, free of Vue's reactive proxies.
    const snapshot: Activity = JSON.parse(JSON.stringify(props.activity))
    const html = buildActivityHtml(snapshot, player)
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    const link = document.createElement('a')
    link.href = url
    link.download = exportFileName(props.activity.title)
    link.click()
    URL.revokeObjectURL(url)
    downloadState.value = 'idle'
  } catch {
    downloadState.value = 'error'
  }
}

async function copyEmbedCode() {
  try {
    await navigator.clipboard.writeText(embedCode.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    // Clipboard access can be denied; the code stays selectable in the box.
  }
}

const buttonClass =
  'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-wait disabled:opacity-60'
const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600'
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        :class="buttonClass"
        :disabled="downloadState === 'working'"
        @click="download"
      >
        {{ t('export.download') }}
      </button>
      <button
        type="button"
        :class="buttonClass"
        :aria-expanded="embedOpen"
        aria-controls="embed-panel"
        @click="embedOpen = !embedOpen"
      >
        {{ t('export.embed') }}
      </button>
    </div>
    <p v-if="downloadState === 'error'" class="mt-2 text-sm text-red-700" role="alert">
      {{ t('export.downloadError') }}
    </p>

    <div
      v-if="embedOpen"
      id="embed-panel"
      class="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-4"
    >
      <p class="text-sm text-slate-600">{{ t('export.embedHelp') }}</p>
      <div>
        <label for="hosted-url" class="text-sm font-medium">{{ t('export.urlLabel') }}</label>
        <input
          id="hosted-url"
          v-model="hostedUrl"
          type="url"
          :class="[inputClass, 'mt-1']"
          :placeholder="t('export.urlPlaceholder')"
        />
      </div>
      <div>
        <label for="embed-code" class="text-sm font-medium">{{ t('export.codeLabel') }}</label>
        <textarea
          id="embed-code"
          readonly
          rows="3"
          :class="[inputClass, 'mt-1 font-mono']"
          :value="embedCode"
          @focus="($event.target as HTMLTextAreaElement).select()"
        />
      </div>
      <div class="flex items-center gap-3">
        <button type="button" :class="buttonClass" @click="copyEmbedCode">
          {{ t('export.copy') }}
        </button>
        <span class="text-sm text-green-700" role="status">
          {{ copied ? t('export.copied') : '' }}
        </span>
      </div>
    </div>
  </div>
</template>

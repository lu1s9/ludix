<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toasts } from '@/composables/useToasts'
import { buildActivityHtml, buildEmbedCode, exportFileName, fetchPlayerAssets } from '@/core/export'
import { resolveText } from '@/core/activity'
import { isRemoteImage, mapImages } from '@/core/imageRefs'
import type { Activity } from '@/core/types'
import { fieldLabelClass, iconAttrs, inputClass, secondaryButtonClass } from './editorStyles'

const props = defineProps<{ activity: Activity }>()
const { t } = useI18n()

/** The format being prepared, if any. */
const downloading = ref<'html' | 'json'>()
const embedOpen = ref(false)
const hostedUrl = ref('')
const copied = ref(false)

const title = computed(() => resolveText(props.activity.title, props.activity.locales[0]))

const embedCode = computed(() =>
  buildEmbedCode(hostedUrl.value || t('export.urlPlaceholder'), title.value),
)

/** Downloads a remote image and returns it as a data URI. */
async function embedImage(image: string): Promise<string> {
  if (!isRemoteImage(image)) return image
  const response = await fetch(image)
  if (!response.ok) throw new Error(`Image not available: ${response.status}`)
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** A portable copy: plain data, with cloud images embedded. */
async function portableCopy(): Promise<Activity> {
  return mapImages(JSON.parse(JSON.stringify(props.activity)) as Activity, embedImage)
}

function save(content: string, type: string, extension: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = exportFileName(title.value).replace(/\.html$/, `.${extension}`)
  link.click()
  URL.revokeObjectURL(url)
}

async function download(format: 'html' | 'json') {
  if (downloading.value) return
  downloading.value = format
  try {
    const activity = await portableCopy()
    if (format === 'json') {
      save(JSON.stringify(activity, null, 2), 'application/json', 'json')
    } else {
      const player = await fetchPlayerAssets(activity.type, import.meta.env.BASE_URL)
      save(buildActivityHtml(activity, player), 'text/html', 'html')
    }
  } catch {
    // Network or server (the player files, a cloud image): the same request can work later.
    toasts.error(t('export.downloadError'), () => void download(format))
  } finally {
    downloading.value = undefined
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

const downloads = [
  { format: 'html', title: 'export.offline', hint: 'export.offlineHint' },
  { format: 'json', title: 'export.editable', hint: 'export.editableHint' },
] as const

const rowClass = 'flex items-center gap-3 border-b border-line py-2.5'
const tileClass = 'flex size-10 flex-none items-center justify-center rounded-btn bg-sand text-ink'
</script>

<template>
  <section>
    <h3 class="text-sm font-extrabold tracking-wider uppercase">{{ t('export.title') }}</h3>

    <div v-for="item in downloads" :key="item.format" :class="rowClass">
      <span :class="tileClass">
        <svg v-bind="iconAttrs" class="size-5">
          <path v-if="item.format === 'html'" d="M12 4v11M7 11l5 5 5-5M5 20h14" />
          <path
            v-else
            d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"
          />
        </svg>
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-0.5">
        <span :id="`export-${item.format}`" class="text-[15px] font-semibold">
          {{ t(item.title) }}
        </span>
        <span class="text-[13px] text-ink-muted">{{ t(item.hint) }}</span>
      </span>
      <!-- Named "Download" plus the row title, so the two buttons differ. -->
      <button
        :id="`export-${item.format}-button`"
        type="button"
        :class="secondaryButtonClass"
        :aria-labelledby="`export-${item.format}-button export-${item.format}`"
        :disabled="downloading !== undefined"
        :aria-busy="downloading === item.format"
        @click="download(item.format)"
      >
        {{ t(downloading === item.format ? 'export.generating' : 'export.download') }}
      </button>
    </div>

    <div :class="[rowClass, { 'border-b-0': !embedOpen }]">
      <span :class="tileClass">
        <svg v-bind="iconAttrs" class="size-5">
          <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
        </svg>
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-0.5">
        <span class="text-[15px] font-semibold">{{ t('export.embed') }}</span>
        <span class="text-[13px] text-ink-muted">{{ t('export.embedHint') }}</span>
      </span>
      <button
        type="button"
        :class="secondaryButtonClass"
        :aria-expanded="embedOpen"
        aria-controls="embed-panel"
        @click="embedOpen = !embedOpen"
      >
        {{ t('export.showCode') }}
      </button>
    </div>

    <div v-if="embedOpen" id="embed-panel" class="mt-3 space-y-3">
      <p class="text-sm text-ink-muted">{{ t('export.embedHelp') }}</p>
      <div>
        <label for="hosted-url" :class="fieldLabelClass">{{ t('export.urlLabel') }}</label>
        <input
          id="hosted-url"
          v-model="hostedUrl"
          type="url"
          :class="[inputClass, 'mt-1 text-sm']"
          :placeholder="t('export.urlPlaceholder')"
        />
      </div>
      <div>
        <label for="embed-code" :class="fieldLabelClass">{{ t('export.codeLabel') }}</label>
        <textarea
          id="embed-code"
          readonly
          rows="3"
          :class="[inputClass, 'mt-1 font-mono text-sm']"
          :value="embedCode"
          @focus="($event.target as HTMLTextAreaElement).select()"
        />
      </div>
      <div class="flex items-center gap-3">
        <button type="button" :class="secondaryButtonClass" @click="copyEmbedCode">
          {{ t('export.copy') }}
        </button>
        <span class="text-sm font-medium" role="status">
          {{ copied ? t('export.copied') : '' }}
        </span>
      </div>
    </div>
  </section>
</template>

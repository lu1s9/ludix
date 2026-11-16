<script setup lang="ts">
// Adds many images at once to a memory or matching activity: each image
// becomes a new pair. Files come from the button, from dropping them anywhere
// on the page or from pasting. It shows how the adjusting goes and, at the
// end, what was added and exactly what was left out.
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { textFromFileName, type BulkFileStatus } from '@/core/bulkImages'
import type { BulkImages } from '@/composables/useBulkImages'
import {
  checkboxClass,
  checkLabelClass,
  iconAttrs,
  linkButtonClass,
  noticeIconPath,
  primaryButtonClass,
} from './editorStyles'

const props = defineProps<{
  /** The queue of the editor that shows this. */
  bulk: BulkImages
  /** Names what the file name is used for, and the limit that was reached. */
  type: 'memory' | 'matching'
  /** Plural name of what is added, in lower case: "pairs". */
  unit: string
}>()

const { t } = useI18n()
const input = ref<HTMLInputElement>()
const useFileName = ref(true)
/** Whether the files of the upload being reported got their text from their name. */
const namedLast = ref(true)
const hintId = useId()

const files = computed(() => props.bulk.files.value)
const running = computed(() => props.bulk.running.value)
const summary = computed(() => props.bulk.summary.value)
const room = computed(() => props.bulk.room())
const max = computed(() => props.bulk.max)
const done = computed(
  () => files.value.filter((file) => !['waiting', 'adjusting'].includes(file.status)).length,
)
/** Position of the file being adjusted, from 1. */
const current = computed(() => Math.min(done.value + 1, files.value.length))
const barWidth = computed(() =>
  files.value.length ? `${Math.round((done.value / files.value.length) * 100)}%` : '0%',
)
const allAdded = computed(() => summary.value.added === summary.value.total)

const roomText = computed(() =>
  room.value > 0
    ? `${t('limits.room', room.value)}.`
    : `${t('limits.full', { max: max.value, items: props.unit })}.`,
)

const resultText = computed(() => {
  const { added, total, overLimit } = summary.value
  if (allAdded.value) {
    const review = namedLast.value ? ` ${t(`bulk.review.${props.type}`)}` : ''
    return t('bulk.added', added) + review
  }
  if (overLimit) return t(`bulk.partialOver.${props.type}`, { added, total, max: max.value }, added)
  return added ? t('bulk.partial', { added, total }, added) : t('bulk.none')
})

const STATUS_MARK: Record<BulkFileStatus, string> = {
  waiting: '·',
  adjusting: '…',
  added: '✓',
  unreadable: '✕',
  limit: '✕',
}

/** Pasted screenshots are all called "image.png": that is not a text for a card. */
const GENERIC_NAME = /^image\.\w+$/i

function add(incoming: File[], pasted = false) {
  if (incoming.length === 0) return
  const named = useFileName.value
  if (!running.value) namedLast.value = named
  props.bulk.enqueue(incoming, (file) =>
    named && !(pasted && GENERIC_NAME.test(file.name)) ? textFromFileName(file.name) : '',
  )
}

function pick(event: Event) {
  const field = event.target as HTMLInputElement
  const picked = [...(field.files ?? [])]
  // Lets the same files be picked again.
  field.value = ''
  add(picked)
}

// --- Dropping anywhere on the page -----------------------------------------
// Only files count: dragging a text or a link is left alone. A field that
// takes one image (ImagePicker) handles its own drag and drop first, and what
// it handled is not taken here.

/** Files are being dragged over the page, outside a field that takes one image. */
const dragging = ref(false)
/** How many files are being dragged, when the browser tells. */
const draggedCount = ref(0)
/** Drag events entered minus left: zero when the files are out of the window. */
let depth = 0

const hasFiles = (event: DragEvent) => Boolean(event.dataTransfer?.types.includes('Files'))

function endDrag() {
  depth = 0
  dragging.value = false
}

function onDragEnter(event: DragEvent) {
  if (!hasFiles(event)) return
  depth++
  draggedCount.value = [...(event.dataTransfer?.items ?? [])].filter(
    (item) => item.kind === 'file',
  ).length
}

function onDragOver(event: DragEvent) {
  if (!hasFiles(event)) return
  if (event.defaultPrevented) {
    // Over a field that takes one image: it shows its own highlight.
    dragging.value = false
    return
  }
  // Without this the browser would open the file instead of giving it to the page.
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  dragging.value = true
}

function onDragLeave(event: DragEvent) {
  if (!hasFiles(event)) return
  depth = Math.max(0, depth - 1)
  if (depth === 0) dragging.value = false
}

function onDrop(event: DragEvent) {
  const handledByField = event.defaultPrevented
  endDrag()
  if (handledByField || !hasFiles(event)) return
  event.preventDefault()
  add([...(event.dataTransfer?.files ?? [])])
}

// --- Pasting ---------------------------------------------------------------

function onPaste(event: ClipboardEvent) {
  const data = event.clipboardData
  const images = [...(data?.files ?? [])].filter((file) => file.type.startsWith('image/'))
  if (images.length === 0) return
  // Cells copied from a spreadsheet come as text and as a picture of them:
  // in a text field, the text is what is being pasted.
  const target = event.target
  const inField =
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches('input, textarea, select'))
  if (inField && data?.getData('text/plain')) return
  event.preventDefault()
  add(images, true)
}

onMounted(() => {
  window.addEventListener('dragenter', onDragEnter)
  window.addEventListener('dragover', onDragOver)
  window.addEventListener('dragleave', onDragLeave)
  window.addEventListener('drop', onDrop)
  window.addEventListener('dragend', endDrag)
  window.addEventListener('paste', onPaste)
})

onBeforeUnmount(() => {
  window.removeEventListener('dragenter', onDragEnter)
  window.removeEventListener('dragover', onDragOver)
  window.removeEventListener('dragleave', onDragLeave)
  window.removeEventListener('drop', onDrop)
  window.removeEventListener('dragend', endDrag)
  window.removeEventListener('paste', onPaste)
})

const IMAGES_ICON =
  'M7 7h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM21 17l-4-4-7 7'
const CHECK_ICON = 'M5 12.5l4.5 4.5L19 7.5'
</script>

<template>
  <div role="group" :aria-label="t('bulk.title')">
    <div
      class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-row border-2 border-dashed border-line-strong bg-white px-4 py-4"
    >
      <svg v-bind="iconAttrs" class="size-8 flex-none text-ink-muted max-sm:hidden">
        <path :d="IMAGES_ICON" />
        <path d="M3 15V6a2 2 0 0 1 2-2h11" />
        <circle cx="10" cy="12" r="1.5" />
      </svg>
      <div class="min-w-0 flex-[1_1_16rem]">
        <p class="font-display text-lg font-bold">
          {{ running ? t('bulk.adding') : t('bulk.drop') }}
        </p>
        <p :id="hintId" class="text-sm text-ink-muted">
          <template v-if="running">{{ t('bulk.addingHint') }}</template>
          <template v-else>{{ t('bulk.eachIsPair') }} {{ roomText }}</template>
        </p>
      </div>
      <input
        ref="input"
        type="file"
        multiple
        accept="image/*"
        hidden
        :aria-label="t('bulk.choose')"
        @change="pick"
      />
      <button
        type="button"
        :class="primaryButtonClass"
        :disabled="room === 0"
        :aria-describedby="hintId"
        @click="input?.click()"
      >
        {{ t('bulk.choose') }}
      </button>
      <p class="basis-full text-[13px] text-ink-muted">{{ t('bulk.pasteHint') }}</p>
    </div>

    <label :class="[checkLabelClass, 'mt-1']">
      <input v-model="useFileName" type="checkbox" :class="checkboxClass" />
      <span class="text-sm">
        {{ t(type === 'memory' ? 'bulk.useFilename' : 'bulk.useFilenameMatching') }}
        <span class="text-ink-muted">{{ t('bulk.useFilenameExample') }}</span>
      </span>
    </label>

    <!-- Always in the page: a polite region added together with its text is often not read. -->
    <div role="status">
      <div v-if="running" class="mt-2 rounded-row border border-line bg-white p-4">
        <div class="flex flex-wrap justify-between gap-x-3 text-sm font-semibold">
          <span>{{ t('bulk.progress', { done: current, total: files.length }) }}</span>
          <span class="font-normal text-ink-muted">{{ t('bulk.keepEditing') }}</span>
        </div>
        <div class="mt-2 h-2 overflow-hidden rounded-full bg-sand" aria-hidden="true">
          <div class="h-full bg-ink" :style="{ width: barWidth }" />
        </div>
      </div>
      <template v-else-if="files.length">
        <p
          v-if="allAdded"
          class="mt-2 flex flex-wrap items-center gap-x-2.5 rounded-row border border-[#15803d] bg-[#dcfce7] py-1 pr-2 pl-4 text-sm font-semibold text-[#14532d]"
        >
          <svg v-bind="iconAttrs" stroke-width="3" class="size-4.5 flex-none">
            <path :d="CHECK_ICON" />
          </svg>
          <span class="min-w-0 flex-[1_1_14rem] py-2.5">
            {{ resultText }}
            <span v-if="type === 'memory' && namedLast" class="font-normal">
              {{ t('bulk.sameCards') }}
            </span>
          </span>
        </p>
        <p
          v-else
          class="mt-2 flex items-start gap-2.5 rounded-t-row bg-warn-soft px-4 pt-3 text-sm font-semibold text-warn"
        >
          <svg v-bind="iconAttrs" class="mt-0.5 size-4.5 flex-none">
            <path :d="noticeIconPath" />
          </svg>
          <span class="min-w-0 flex-1">{{ resultText }}</span>
        </p>
      </template>
    </div>

    <!-- One line per file while they are adjusted. Outside the polite region, which says how many are done. -->
    <ul
      v-if="running"
      class="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[13px]"
      :aria-label="t('bulk.title')"
    >
      <li
        v-for="(file, index) in files"
        :key="index"
        class="max-w-full break-all"
        :class="{
          'text-ink-faint': file.status === 'waiting',
          'font-semibold text-ink': file.status === 'adjusting',
          'text-ink-muted': file.status === 'added',
          'font-semibold text-warn': file.status === 'unreadable' || file.status === 'limit',
        }"
      >
        <span aria-hidden="true">{{ STATUS_MARK[file.status] }}</span>
        {{ file.name }}
        <span
          :class="{ 'sr-only': file.status !== 'unreadable' && file.status !== 'limit' }"
          class="font-normal"
        >
          · {{ t(`bulk.status.${file.status}`) }}
        </span>
      </li>
    </ul>

    <template v-if="!running && files.length">
      <div
        v-if="summary.leftOut.length"
        class="rounded-b-row bg-warn-soft px-4 pb-1 text-sm text-warn"
      >
        <p class="pt-2 font-semibold">{{ t('bulk.leftOut', summary.leftOut.length) }}</p>
        <ul class="mt-1 list-disc space-y-0.5 pl-5">
          <li v-for="(file, index) in summary.leftOut" :key="index" class="break-all">
            {{ t(`bulk.reason.${file.reason}`, { name: file.name }) }}
          </li>
        </ul>
        <button type="button" :class="[linkButtonClass, '-ml-2 text-warn!']" @click="bulk.clear()">
          {{ t('bulk.dismiss') }}
        </button>
      </div>
      <button v-else type="button" :class="linkButtonClass" @click="bulk.clear()">
        {{ t('bulk.dismiss') }}
      </button>
    </template>

    <!-- Shown while files are dragged over the page. It takes no pointer or keyboard: the page under it gets the drop. -->
    <div
      v-if="dragging"
      class="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-paper/85 p-6 print:hidden"
      aria-hidden="true"
    >
      <div
        class="flex min-h-64 w-full max-w-3xl flex-col items-center justify-center gap-3 rounded-[28px] border-4 border-dashed border-ink bg-white p-6 text-center"
      >
        <svg v-bind="iconAttrs" class="size-14">
          <path d="M12 3v12M7 10l5 5 5-5M5 19h14" />
        </svg>
        <p class="font-display text-2xl font-bold">
          {{ draggedCount ? t('bulk.dropHere', draggedCount) : t('bulk.dropHereAny') }}
        </p>
        <p class="text-ink-muted">{{ t('bulk.dropHereSub') }} · {{ roomText }}</p>
      </div>
    </div>
  </div>
</template>

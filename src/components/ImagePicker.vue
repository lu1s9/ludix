<script setup lang="ts">
// The image of a question, a card or an item. Four states: empty (pick a file
// or drop one here), adjusting (the file is being made smaller), with image
// (change or remove) and error (the file could not be read). With an image,
// an optional field takes its description (the alternative text when playing).
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { compressImage } from '@/core/images'
import type { Locale, LocalizedText } from '@/core/types'
import {
  dangerButtonClass,
  fieldLabelClass,
  iconAttrs,
  linkButtonClass,
  noticeIconPath,
  secondaryButtonClass,
} from './editorStyles'
import LocalizedInput from './LocalizedInput.vue'

/** Most characters of a description: what a screen reader says in one breath. */
const ALT_MAX = 120

/** The image as a data URI, or undefined when there is none. */
const image = defineModel<string | undefined>({ required: true })
/** What the image shows, per language. Undefined when nothing has been written. */
const alt = defineModel<LocalizedText | undefined>('alt')
defineProps<{
  /** Language the description is being written in. */
  locale: Locale
  /**
   * A 64 px thumbnail at the start of a row, with the fields of the row (the
   * default slot) next to it. Without it, a wide area on its own line.
   */
  compact?: boolean
}>()
defineSlots<{ default?(): unknown }>()

const { t } = useI18n()
const input = ref<HTMLInputElement>()
/** The name of the file that could not be read, if the last one failed. */
const failedName = ref<string>()
const adjusting = ref(false)
/** A file is being dragged over the field. */
const dragging = ref(false)
/** Compact only: the Change / Remove actions and the description are open under the row. */
const actionsOpen = ref(false)
const altId = useId()

/** An activity with no description keeps no trace of the field: empty or blank texts are not stored. */
const description = computed<LocalizedText>({
  get: () => alt.value ?? {},
  set: (next) => {
    const written = Object.entries(next).filter(([, text]) => text.trim())
    alt.value = written.length ? Object.fromEntries(written) : undefined
  },
})

async function read(file: File | undefined) {
  if (!file || adjusting.value) return
  failedName.value = undefined
  adjusting.value = true
  try {
    image.value = await compressImage(file)
    // The description was of the image this one replaces.
    alt.value = undefined
    actionsOpen.value = false
  } catch {
    // The same file would fail again: no retry, the message asks for another one.
    failedName.value = file.name
  } finally {
    adjusting.value = false
  }
}

function pick(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  // Lets the same file be picked again.
  field.value = ''
  void read(file)
}

function drop(event: DragEvent) {
  dragging.value = false
  const files = [...(event.dataTransfer?.files ?? [])]
  // One image per field: the first image dropped, or the first file so the error names it.
  void read(files.find((file) => file.type.startsWith('image/')) ?? files[0])
}

function dragLeave(event: DragEvent) {
  const to = event.relatedTarget
  if (!(to instanceof Node) || !(event.currentTarget as Node).contains(to)) dragging.value = false
}

function remove() {
  image.value = undefined
  // A description is never kept without its image.
  alt.value = undefined
  actionsOpen.value = false
}

const IMAGE_ICON =
  'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM21 16l-5-5-9 9'
const ADJUSTING_ICON = 'M12 3a9 9 0 1 0 9 9'
</script>

<template>
  <div @dragover.prevent="dragging = true" @dragleave="dragLeave" @drop.prevent="drop">
    <input ref="input" type="file" accept="image/*" hidden @change="pick" />

    <template v-if="compact">
      <!-- The fields sit at the middle of the thumbnail, and stay there when notes show under them. -->
      <div class="flex items-start gap-2.5">
        <div
          v-if="adjusting"
          class="flex size-16 flex-none items-center justify-center rounded-btn border border-line bg-sand text-ink-muted"
          role="status"
          aria-busy="true"
        >
          <svg v-bind="iconAttrs" class="size-5"><path :d="ADJUSTING_ICON" /></svg>
          <span class="sr-only">{{ t('image.adjusting') }}</span>
        </div>
        <button
          v-else-if="image"
          type="button"
          class="size-16 flex-none cursor-pointer overflow-hidden rounded-btn border bg-white"
          :class="dragging ? 'border-ink' : 'border-line'"
          :aria-label="t('image.options')"
          :title="t('image.options')"
          :aria-expanded="actionsOpen"
          @click="actionsOpen = !actionsOpen"
        >
          <img :src="image" alt="" class="size-full object-cover" />
        </button>
        <button
          v-else
          type="button"
          class="flex size-16 flex-none cursor-pointer items-center justify-center rounded-btn border-2 border-dashed"
          :class="[
            failedName
              ? 'border-danger/40 bg-danger-soft text-danger'
              : 'border-line-strong bg-white text-ink-faint hover:border-ink hover:text-ink',
            { 'border-ink! bg-sand! text-ink!': dragging },
          ]"
          :aria-label="t('image.add')"
          :title="`${t('image.add')} · ${t('image.dropHint')}`"
          @click="input?.click()"
        >
          <svg v-bind="iconAttrs" class="size-6">
            <path :d="IMAGE_ICON" />
            <circle cx="9" cy="10" r="2" />
          </svg>
        </button>
        <div class="min-w-0 flex-1 pt-2.5"><slot /></div>
      </div>
      <div v-if="image && actionsOpen && !adjusting" class="mt-1 flex gap-2">
        <button type="button" :class="linkButtonClass" @click="input?.click()">
          {{ t('image.change') }}
        </button>
        <button type="button" :class="dangerButtonClass" @click="remove">
          {{ t('image.remove') }}
        </button>
      </div>
      <p
        v-if="failedName"
        class="mt-1 flex flex-wrap items-center gap-x-2 text-sm font-medium text-danger"
        role="alert"
      >
        <svg v-bind="iconAttrs" class="size-4 flex-none"><path :d="noticeIconPath" /></svg>
        <span class="min-w-0 flex-[1_1_10rem]">{{ t('image.error', { name: failedName }) }}</span>
        <button type="button" :class="linkButtonClass" @click="input?.click()">
          {{ t('image.chooseOther') }}
        </button>
      </p>
    </template>

    <template v-else>
      <div
        v-if="failedName"
        class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-row border-2 border-dashed border-danger/40 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger"
        role="alert"
      >
        <svg v-bind="iconAttrs" class="size-5 flex-none"><path :d="noticeIconPath" /></svg>
        <span class="min-w-0 flex-[1_1_12rem]">{{ t('image.error', { name: failedName }) }}</span>
        <button type="button" :class="secondaryButtonClass" @click="input?.click()">
          {{ t('image.chooseOther') }}
        </button>
      </div>
      <div
        v-if="adjusting"
        class="flex min-h-16 items-center justify-center gap-2.5 rounded-row border border-line bg-sand px-4 text-sm font-semibold text-ink-muted"
        role="status"
        aria-busy="true"
      >
        <svg v-bind="iconAttrs" class="size-5 flex-none"><path :d="ADJUSTING_ICON" /></svg>
        {{ t('image.adjusting') }}
      </div>
      <div
        v-else-if="image"
        class="inline-block max-w-full overflow-hidden rounded-row border bg-white align-top"
        :class="dragging ? 'border-ink' : 'border-line'"
      >
        <img :src="image" alt="" class="block max-h-40 max-w-full" />
        <div class="flex justify-between gap-2 px-1.5">
          <button type="button" :class="linkButtonClass" @click="input?.click()">
            {{ t('image.change') }}
          </button>
          <button type="button" :class="dangerButtonClass" @click="remove">
            {{ t('image.remove') }}
          </button>
        </div>
      </div>
      <button
        v-else-if="!failedName"
        type="button"
        class="flex min-h-16 w-full cursor-pointer flex-wrap items-center justify-center gap-x-2 rounded-row border-2 border-dashed px-4 py-2 text-sm font-semibold text-ink hover:border-ink"
        :class="dragging ? 'border-ink bg-sand' : 'border-line-strong bg-white'"
        @click="input?.click()"
      >
        <svg v-bind="iconAttrs" class="size-5 flex-none text-ink-muted">
          <path :d="IMAGE_ICON" />
          <circle cx="9" cy="10" r="2" />
        </svg>
        {{ t('image.add') }}
        <span class="font-normal text-ink-muted">{{ t('image.dropHint') }}</span>
      </button>
    </template>

    <!-- Optional, and never in the way: in a row it opens with Change / Remove. -->
    <div v-if="image && !adjusting && (!compact || actionsOpen)" class="mt-2 max-w-md">
      <label :for="altId" :class="fieldLabelClass">{{ t('image.alt') }}</label>
      <p class="text-[13px] text-ink-muted">{{ t('image.altHint') }}</p>
      <LocalizedInput
        :id="altId"
        v-model="description"
        :locale="locale"
        :max="ALT_MAX"
        class="mt-1"
      />
    </div>
  </div>
</template>

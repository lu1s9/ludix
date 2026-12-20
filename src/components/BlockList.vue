<script lang="ts">
import type { InjectionKey, Ref } from 'vue'
import type { Activity, Locale } from '@/core/types'

/**
 * The activity being edited, provided by the editor page so the list can
 * offer the spreadsheet import without every activity editor passing it on.
 */
export const importTargetKey: InjectionKey<{
  activity: Ref<Activity | undefined>
  locale: Ref<Locale>
}> = Symbol('importTarget')

/**
 * Ids of the items that were started but will not show when playing, in
 * order. Provided by the editor page, which also shows them next to "Play".
 */
export const incompleteKey: InjectionKey<Ref<string[]>> = Symbol('incomplete')

/** Id in the page of the block (row, item or tag) of an item. */
export const blockDomId = (id: string) => `block-${id}`

/** Brings the block of an item into view and puts the focus in it. */
export function goToBlock(id: string) {
  const block = document.getElementById(blockDomId(id))
  if (!block) return
  block.scrollIntoView({ block: 'center' })
  block
    .querySelector<HTMLElement>('input:not([type="file"]), textarea, button')
    ?.focus({ preventScroll: true })
}
</script>

<script setup lang="ts" generic="T extends { id: string }">
// The list of blocks of an activity (words, pairs, questions…): a header with
// how many there are and how many fit, the spreadsheet import, one numbered
// row per block with its remove button, and the button that adds another.
import { computed, inject, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import AiDraftHelper from './AiDraftHelper.vue'
import CsvImport from './CsvImport.vue'
import { addBlockClass, iconAttrs, noticeIconPath, secondaryButtonClass } from './editorStyles'
import LimitIndicator from './LimitIndicator.vue'
import RemoveButton from './RemoveButton.vue'

const props = defineProps<{
  /** Plural name of the blocks, for example "Words". */
  title: string
  items: T[]
  /** Name of the block at a position (from 1), for example "Word 2". */
  itemLabel?: (n: number) => string
  /** Label of the remove button at a position (from 1). */
  removeLabel?: (n: number) => string
  addLabel?: string
  /** The fields have a label above them, so the number and the bin move down to line up. */
  labelled?: boolean
  /** The fields sit next to a 64 px thumbnail, so the number and the bin move down to their middle. */
  thumbnails?: boolean
  /** How many blocks fit. Reaching it only stops adding: what is there stays. */
  limit?: {
    max: number
    /** Plural name of the blocks in lower case, for example "pairs". */
    unit: string
    /** How many count towards the limit, when it is not every item. */
    count?: number
    /** Replaces "Maximum" when the list is full. */
    fullLabel?: string
  }
  /** Blocks just added in bulk, marked with a green border and this label until it is dismissed. */
  fresh?: { ids: string[]; label: string }
}>()

defineEmits<{ add: []; remove: [index: number] }>()

defineSlots<{
  /** The fields of one block. `incomplete`: it will not show when playing. */
  default?(props: { item: T; index: number; incomplete: boolean }): unknown
  /** Replaces the rows and the add button, for a list that is not written as rows. */
  body?(): unknown
  /** Help shown above the list. */
  hint?(): unknown
  /** What can be done about the limit, shown under the indicator. */
  'limit-note'?(): unknown
  /** Messages about the whole list, shown under it. */
  notice?(): unknown
}>()

const { t } = useI18n()
const target = inject(importTargetKey, undefined)
const incomplete = inject(incompleteKey, undefined)
const importOpen = ref(false)
const aiOpen = ref(false)
const headingId = useId()
const importId = useId()
const aiId = useId()

function toggleImport() {
  importOpen.value = !importOpen.value
  if (importOpen.value) aiOpen.value = false
}

function toggleAi() {
  aiOpen.value = !aiOpen.value
  if (aiOpen.value) importOpen.value = false
}

const count = computed(() => props.limit?.count ?? props.items.length)
const isFull = computed(() => props.limit !== undefined && count.value >= props.limit.max)
const incompleteIds = computed(() => incomplete?.value ?? [])
const freshIds = computed(() => props.fresh?.ids ?? [])
</script>

<template>
  <section :aria-labelledby="headingId">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 :id="headingId" class="font-display text-xl font-bold">
        {{ title }}
        <span v-if="!limit" class="font-normal text-ink-faint">· {{ items.length }}</span>
      </h2>
      <div v-if="target?.activity.value" class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          :class="secondaryButtonClass"
          :aria-expanded="aiOpen"
          :aria-controls="aiId"
          @click="toggleAi"
        >
          <svg v-bind="iconAttrs" class="size-4.5">
            <path d="M4 19h16M6 15l4-10 4 10M7.5 11.5h5M18 5v6M15 8h6" />
          </svg>
          {{ t('aiDraft.open') }}
        </button>
        <button
          type="button"
          :class="secondaryButtonClass"
          :aria-expanded="importOpen"
          :aria-controls="importId"
          @click="toggleImport"
        >
          <svg v-bind="iconAttrs" class="size-4.5">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M3 10h18M3 15h18M9 4v16" />
          </svg>
          {{ t('csv.open') }}
        </button>
      </div>
    </div>

    <LimitIndicator
      v-if="limit"
      class="mt-2"
      :count="count"
      :max="limit.max"
      :unit="limit.unit"
      :full-label="limit.fullLabel"
    >
      <slot name="limit-note" />
    </LimitIndicator>

    <!-- Kept in the page while closed, so pasted rows survive closing it. -->
    <AiDraftHelper
      v-if="target?.activity.value"
      v-show="aiOpen"
      :id="aiId"
      :activity="target.activity.value"
      :locale="target.locale.value"
      class="mt-3"
    />
    <CsvImport
      v-if="target?.activity.value"
      v-show="importOpen"
      :id="importId"
      :activity="target.activity.value"
      :locale="target.locale.value"
      class="mt-3"
    />

    <slot name="hint" />

    <div
      v-if="incompleteIds.length"
      class="mt-3 flex flex-wrap items-center gap-x-3 rounded-row bg-warn-soft py-1 pr-2 pl-4 text-sm font-semibold text-warn"
    >
      <svg v-bind="iconAttrs" class="size-4.5 flex-none"><path :d="noticeIconPath" /></svg>
      <p class="flex-[1_1_14rem] py-2.5" role="status">
        {{ t('editor.incomplete.summary', incompleteIds.length) }}
      </p>
      <button
        type="button"
        class="min-h-11 cursor-pointer rounded-btn px-2 underline underline-offset-4 hover:bg-white/60"
        @click="goToBlock(incompleteIds[0])"
      >
        {{ t('editor.incomplete.goToFirst') }}
      </button>
    </div>

    <slot v-if="$slots.body" name="body" />
    <template v-else>
      <ul v-if="items.length" class="mt-3 space-y-2.5">
        <li v-for="(item, index) in items" :key="item.id">
          <div
            :id="blockDomId(item.id)"
            role="group"
            :aria-label="itemLabel?.(index + 1)"
            class="rounded-row border bg-white py-3.5 pr-3.5 pl-4"
            :class="
              incompleteIds.includes(item.id)
                ? 'border-warn-line'
                : freshIds.includes(item.id)
                  ? 'border-[#15803d] shadow-[0_0_0_1px_#15803d]'
                  : 'border-line'
            "
          >
            <!-- Never the colour alone: a new block also says so. -->
            <p
              v-if="freshIds.includes(item.id)"
              class="mr-1.5 mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-1 text-xs font-bold text-[#14532d]"
            >
              <svg v-bind="iconAttrs" stroke-width="3" class="size-3.5 flex-none">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {{ fresh?.label }}
            </p>
            <p
              v-if="incompleteIds.includes(item.id)"
              class="mb-2 inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-2.5 py-1 text-xs font-bold text-warn"
            >
              <svg v-bind="iconAttrs" class="size-3.5 flex-none">
                <path :d="noticeIconPath" />
              </svg>
              {{ t('editor.incomplete.label') }}
            </p>
            <div class="flex items-start gap-3">
              <span
                class="flex h-11 w-6 flex-none items-center font-bold text-ink-faint"
                :class="{ 'mt-6': labelled, 'relative top-2.5': thumbnails }"
                aria-hidden="true"
              >
                {{ index + 1 }}
              </span>
              <div class="min-w-0 flex-1">
                <slot :item="item" :index="index" :incomplete="incompleteIds.includes(item.id)" />
              </div>
              <RemoveButton
                :label="removeLabel?.(index + 1) ?? ''"
                :class="{ 'mt-6': labelled, 'relative top-2.5': thumbnails }"
                @click="$emit('remove', index)"
              />
            </div>
          </div>
        </li>
      </ul>

      <slot name="notice" />

      <button
        type="button"
        :class="[addBlockClass, 'mt-3']"
        :disabled="isFull"
        @click="$emit('add')"
      >
        {{ isFull && limit ? t('limits.full', { max: limit.max, items: limit.unit }) : addLabel }}
      </button>
    </template>
  </section>
</template>

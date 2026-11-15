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
</script>

<script setup lang="ts" generic="T extends { id: string }">
// The list of blocks of an activity (words, pairs, questions…): a header with
// the count and the spreadsheet import, one numbered row per block with its
// remove button, and the button that adds another.
import { inject, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import CsvImport from './CsvImport.vue'
import { addBlockClass, iconAttrs, secondaryButtonClass } from './editorStyles'
import RemoveButton from './RemoveButton.vue'

defineProps<{
  /** Plural name of the blocks, for example "Words". */
  title: string
  items: T[]
  /** Name of the block at a position (from 1), for example "Word 2". */
  itemLabel: (n: number) => string
  /** Label of the remove button at a position (from 1). */
  removeLabel: (n: number) => string
  addLabel: string
  /** The fields have a label above them, so the number and the bin move down to line up. */
  labelled?: boolean
}>()

defineEmits<{ add: []; remove: [index: number] }>()

defineSlots<{
  /** The fields of one block. */
  default(props: { item: T; index: number }): unknown
  /** Help shown above the list. */
  hint?(): unknown
  /** Messages about the whole list, shown under it. */
  notice?(): unknown
}>()

const { t } = useI18n()
const target = inject(importTargetKey, undefined)
const importOpen = ref(false)
const headingId = useId()
const importId = useId()
</script>

<template>
  <section :aria-labelledby="headingId">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 :id="headingId" class="font-display text-xl font-bold">
        {{ title }} <span class="font-normal text-ink-faint">· {{ items.length }}</span>
      </h2>
      <button
        v-if="target?.activity.value"
        type="button"
        :class="secondaryButtonClass"
        :aria-expanded="importOpen"
        :aria-controls="importId"
        @click="importOpen = !importOpen"
      >
        <svg v-bind="iconAttrs" class="size-4.5">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 10h18M3 15h18M9 4v16" />
        </svg>
        {{ t('csv.open') }}
      </button>
    </div>

    <!-- Kept in the page while closed, so pasted rows survive closing it. -->
    <CsvImport
      v-if="target?.activity.value"
      v-show="importOpen"
      :id="importId"
      :activity="target.activity.value"
      :locale="target.locale.value"
      class="mt-3"
    />

    <slot name="hint" />

    <ul v-if="items.length" class="mt-3 space-y-2.5">
      <li v-for="(item, index) in items" :key="item.id">
        <div
          role="group"
          :aria-label="itemLabel(index + 1)"
          class="flex items-start gap-3 rounded-row border border-line bg-white py-3.5 pr-3.5 pl-4"
        >
          <span
            class="flex h-11 w-6 flex-none items-center font-bold text-ink-faint"
            :class="{ 'mt-6': labelled }"
            aria-hidden="true"
          >
            {{ index + 1 }}
          </span>
          <div class="min-w-0 flex-1">
            <slot :item="item" :index="index" />
          </div>
          <RemoveButton
            :label="removeLabel(index + 1)"
            :class="{ 'mt-6': labelled }"
            @click="$emit('remove', index)"
          />
        </div>
      </li>
    </ul>

    <slot name="notice" />

    <button type="button" :class="[addBlockClass, 'mt-3']" @click="$emit('add')">
      {{ addLabel }}
    </button>
  </section>
</template>

<script setup lang="ts">
// The bar that stays at the top of the editor: the way back, what is being
// edited and whether it is saved, and the actions on the whole activity.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { SaveStatus } from '@/composables/useAutosave'
import type { Activity } from '@/core/types'
import {
  ghostButtonClass,
  iconAttrs,
  noticeIconPath,
  primaryButtonClass,
  secondaryButtonClass,
} from './editorStyles'
import SharePopover from './SharePopover.vue'
import TypeIcon from './TypeIcon.vue'

const props = defineProps<{
  activity: Activity
  /** The title in the language being written. */
  title: string
  saveStatus: SaveStatus
  /** Seconds until the next automatic retry, while retrying. */
  retryIn: number
  /** Unsaved changes are kept in the browser (account activities); otherwise only in this tab. */
  keptInBrowser: boolean
  /** How many started items will not show when playing. */
  incomplete: number
}>()
const emit = defineEmits<{ retry: []; goToIncomplete: [] }>()
const { t } = useI18n()

/** The short status next to the activity type. */
const statusText = computed(() => {
  switch (props.saveStatus) {
    case 'saved':
      return t('editor.saved')
    case 'saving':
      return t('editor.saving')
    case 'retrying':
      return t('save.retrying', { s: props.retryIn })
    case 'offline':
      return t('save.offlineShort')
    default:
      return t('save.failed')
  }
})
</script>

<template>
  <!-- Positioned at every width: the Share panel hangs from this bar. -->
  <header
    class="relative z-10 -mx-4 border-b border-line bg-paper/95 px-4 py-3 sm:sticky sm:top-0 sm:-mx-6 sm:px-6"
  >
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <RouterLink :to="{ name: 'library' }" :class="[ghostButtonClass, '-ml-2 px-2']">
        <svg v-bind="iconAttrs" class="size-4.5"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        {{ t('common.backToActivities') }}
      </RouterLink>
      <span class="hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true" />
      <div class="flex min-w-0 flex-[1_1_14rem] items-center gap-3">
        <TypeIcon :type="activity.type" :size="34" />
        <div class="flex min-w-0 flex-col">
          <h1 class="truncate font-display text-lg leading-tight font-bold">
            {{ title || t('common.untitled') }}
          </h1>
          <span class="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-muted">
            {{ t(`activityTypes.${activity.type}.label`) }}
            <span aria-hidden="true">·</span>
            <span
              class="inline-flex items-center gap-1"
              :class="{
                'font-semibold text-danger': saveStatus === 'retrying' || saveStatus === 'failed',
                'font-semibold text-warn': saveStatus === 'offline',
              }"
              role="status"
            >
              <svg
                v-if="saveStatus === 'saved'"
                v-bind="iconAttrs"
                stroke-width="3"
                class="size-3.5"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              {{ statusText }}
            </span>
          </span>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <RouterLink :to="{ name: 'print', params: { id: activity.id } }" :class="ghostButtonClass">
          <svg v-bind="iconAttrs" class="size-4.5">
            <path
              d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"
            />
            <path d="M7 14h10v6H7z" />
          </svg>
          {{ t('print.print') }}
        </RouterLink>
        <SharePopover :activity="activity" />
        <!-- Next to "Play", so nobody finds out in front of the class. -->
        <button
          v-if="incomplete > 0"
          type="button"
          class="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-btn bg-warn-soft px-3 text-sm font-semibold text-warn underline underline-offset-4"
          :aria-label="`${t('editor.incomplete.summary', incomplete)} ${t('editor.incomplete.goToFirst')}`"
          :title="t('editor.incomplete.summary', incomplete)"
          @click="emit('goToIncomplete')"
        >
          <svg v-bind="iconAttrs" class="size-4.5 flex-none"><path :d="noticeIconPath" /></svg>
          {{ t('editor.incomplete.short', incomplete) }}
        </button>
        <RouterLink :to="{ name: 'play', params: { id: activity.id } }" :class="primaryButtonClass">
          <svg v-bind="iconAttrs" fill="currentColor" class="size-4">
            <path d="M7 5l12 7-12 7z" />
          </svg>
          {{ t('common.play') }}
        </RouterLink>
      </div>
    </div>
    <!-- What is safe and what can be done, once saving needs the person's attention. -->
    <div
      v-if="saveStatus === 'failed'"
      class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-row bg-danger-soft px-4 py-2 text-[15px] font-medium text-danger"
      role="alert"
    >
      <p class="flex-[1_1_16rem] py-1.5">
        {{ t(keptInBrowser ? 'save.failedKept' : 'save.failedHere') }}
      </p>
      <button type="button" :class="secondaryButtonClass" @click="emit('retry')">
        {{ t('request.retry') }}
      </button>
    </div>
    <p
      v-else-if="saveStatus === 'offline'"
      class="mt-3 rounded-row bg-warn-soft px-4 py-3 text-[15px] font-medium text-warn"
      role="alert"
    >
      {{ t('save.offline') }}
    </p>
  </header>
</template>

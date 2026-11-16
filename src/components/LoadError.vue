<script setup lang="ts">
// Something could not be loaded and trying again may work: what happened,
// what is safe, a button to retry and (in the slot) another way out.
// It stays on screen while the retry runs, so the focus stays on its button.
import { useI18n } from 'vue-i18n'
import { iconAttrs, primaryButtonClass } from './editorStyles'

const props = defineProps<{
  /** What happened, in the person's words. */
  title: string
  /** What is safe: "Your activities were not lost." */
  safe?: string
  /** Times it has been tried. From the second failure on, the advice changes. */
  attempts: number
  /** A retry is running. */
  busy?: boolean
}>()
const emit = defineEmits<{ retry: [] }>()
const { t } = useI18n()

function retry() {
  if (!props.busy) emit('retry')
}
</script>

<template>
  <div
    class="flex flex-col items-start gap-3 rounded-card border border-line bg-white p-5"
    role="alert"
  >
    <span class="flex size-11 items-center justify-center rounded-xl bg-danger-soft text-danger">
      <svg v-bind="iconAttrs" class="size-5.5">
        <path
          d="M12 8v5M12 16.5v.5M10.3 3.9L2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
        />
      </svg>
    </span>
    <div class="flex flex-col gap-1">
      <p class="font-semibold">{{ title }}</p>
      <p class="text-[15px] leading-normal text-ink-muted">
        {{ t(attempts >= 2 ? 'request.keepsFailing' : 'request.checkConnection') }} {{ safe }}
      </p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <!-- Not `disabled`: a disabled button would drop the keyboard focus. -->
      <button
        type="button"
        :class="[primaryButtonClass, { 'cursor-wait opacity-50': busy }]"
        :aria-disabled="busy"
        @click="retry"
      >
        {{ t(busy ? 'request.retrying' : 'request.retry') }}
      </button>
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
// How full a list is: "6 of 12 pairs", what is left, and a bar. It warns
// before the limit is reached (amber) and says when it is (red); the words
// carry the meaning, the colour only repeats it.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { limitState } from '@/core/limits'

const props = defineProps<{
  count: number
  max: number
  /** Plural name of what is counted, in lower case: "pairs". */
  unit?: string
  /** Replaces "6 of 12 pairs", for what is not counted in items. */
  label?: string
  /** Replaces what is said on the right in every state. */
  status?: string
  /** Replaces "Maximum" when the list is full. */
  fullLabel?: string
}>()

const { t } = useI18n()
const state = computed(() => limitState(props.count, props.max))
const statusText = computed(() => {
  if (props.status) return props.status
  if (state.value === 'full') return props.fullLabel ?? t('limits.max')
  return t(state.value === 'near' ? 'limits.left' : 'limits.room', props.max - props.count)
})
const width = computed(() => `${Math.min(100, Math.round((props.count / props.max) * 100))}%`)
</script>

<template>
  <div>
    <div class="flex flex-wrap justify-between gap-x-3 text-sm font-semibold">
      <span>{{ label ?? t('limits.count', { count, max, items: unit }) }}</span>
      <span
        :class="{
          'text-ink-muted': state === 'ok',
          'text-warn': state === 'near',
          'text-danger': state === 'full',
        }"
      >
        {{ statusText }}
      </span>
    </div>
    <div class="mt-1.5 h-2 rounded-full bg-sand" aria-hidden="true">
      <div
        class="h-full rounded-full"
        :class="{
          'bg-ink': state === 'ok',
          'bg-warn-line': state === 'near',
          'bg-danger': state === 'full',
        }"
        :style="{ width }"
      />
    </div>
    <!-- An activity made before the limits, or imported: nothing is taken away. -->
    <p v-if="unit && count > max" class="mt-1.5 text-[13px] text-ink-muted">
      {{ t('limits.over', { max, items: unit }) }}
    </p>
    <slot />
  </div>
</template>

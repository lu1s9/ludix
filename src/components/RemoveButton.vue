<script setup lang="ts">
// The bin button that removes a row. Grey until hovered or focused, then red;
// the bin shape and the label carry the meaning, not the colour.
import { iconAttrs } from './editorStyles'

defineProps<{
  /** What it removes, for example "Remove word 2". */
  label: string
}>()
</script>

<template>
  <button
    type="button"
    class="flex size-11 flex-none cursor-pointer items-center justify-center rounded-btn text-ink-faint hover:bg-danger-soft hover:text-danger focus-visible:bg-danger-soft focus-visible:text-danger disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-faint"
    :aria-label="label"
    :title="label"
  >
    <svg v-bind="iconAttrs" class="size-5">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  </button>
</template>

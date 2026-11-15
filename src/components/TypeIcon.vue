<script setup lang="ts">
// The icon of an activity type on its coloured tile. Decorative: the name of
// the type is always written next to it.
// Uses no Tailwind and nothing from the app, so the players can use it too.
import { computed } from 'vue'
import { typeIcons } from '@/core/typeIcons'
import type { ActivityType } from '@/core/types'

const props = withDefaults(
  defineProps<{
    type: ActivityType
    /** Side of the tile, in pixels. */
    size?: number
  }>(),
  { size: 44 },
)

const icon = computed(() => typeIcons[props.type])
</script>

<template>
  <span
    class="type-icon"
    aria-hidden="true"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: `${Math.round(size * 0.27)}px`,
      color: icon.fg,
      background: icon.bg,
    }"
  >
    <!-- eslint-disable vue/no-v-html -- fixed markup from typeIcons.ts -->
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      v-html="icon.paths"
    />
    <!-- eslint-enable vue/no-v-html -->
  </span>
</template>

<style scoped>
.type-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
}

.type-icon svg {
  width: 55%;
  height: 55%;
}
</style>

<script setup lang="ts">
// The Ludix mark: a white sparkle on a coral tile. Decorative; whoever uses it
// writes the name next to it.
withDefaults(
  defineProps<{
    /** Side of the tile, in pixels. */
    size?: number
  }>(),
  { size: 34 },
)
</script>

<template>
  <span
    class="app-logo"
    aria-hidden="true"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: `${Math.round(size * 0.3)}px`,
    }"
  >
    <svg viewBox="0 0 24 24" fill="#fff">
      <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" />
      <circle cx="19" cy="4.5" r="1.4" />
      <circle cx="5" cy="19" r="1.1" />
    </svg>
  </span>
</template>

<style scoped>
.app-logo {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  background: #e8553d;
}

.app-logo svg {
  width: 65%;
  height: 65%;
}
</style>

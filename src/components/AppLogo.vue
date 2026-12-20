<script setup lang="ts">
// The Ludix mark ("Encaje Modular"): a geometric L embracing an X.
// Decorative; whoever uses it writes the name next to it.
withDefaults(
  defineProps<{
    /** Side of the icon, in pixels. */
    size?: number
    /**
     * - `tile`: dark ink square with white L and emerald X (header, login).
     * - `mark`: bare icon on light surface (ink L, emerald X).
     * - `mono`: bare single-color icon using `currentColor` (print, watermarks).
     */
    variant?: 'tile' | 'mark' | 'mono'
  }>(),
  { size: 34, variant: 'tile' },
)
</script>

<template>
  <span
    class="app-logo"
    :class="`is-${variant}`"
    aria-hidden="true"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: variant === 'tile' ? `${Math.round(size * 0.28)}px` : undefined,
      padding: variant === 'tile' ? `${Math.round(size * 0.14)}px` : undefined,
    }"
  >
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        class="logo-l"
        d="M10 9C10 7.895 10.895 7 12 7H17C18.105 7 19 7.895 19 9V31H37C38.105 31 39 31.895 39 33V38C39 39.105 38.105 40 37 40H12C10.895 40 10 39.105 10 38V9Z"
      />
      <path
        class="logo-x"
        d="M24.5 11.5L36.5 23.5M36.5 11.5L24.5 23.5"
        stroke-width="5.5"
        stroke-linecap="round"
      />
    </svg>
  </span>
</template>

<style scoped>
.app-logo {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
}

.app-logo svg {
  width: 100%;
  height: 100%;
}

.is-tile {
  background: var(--color-ink);
}

.is-tile .logo-l {
  fill: #ffffff;
}

.is-tile .logo-x {
  stroke: var(--color-brand-bright);
}

.is-mark .logo-l {
  fill: var(--color-ink);
}

.is-mark .logo-x {
  stroke: var(--color-brand);
}

.is-mono .logo-l {
  fill: currentColor;
}

.is-mono .logo-x {
  stroke: currentColor;
}
</style>

<script setup lang="ts" generic="T extends string | number | boolean">
// A choice among a few values, all in view: a tray with one button per value.
// It is a radio group: Tab reaches the chosen value and the arrows change it.
import { iconAttrs } from './editorStyles'

const model = defineModel<T>({ required: true })
const props = defineProps<{
  options: {
    value: T
    label: string
    /** A mark drawn before the label, when the values are "right" and "wrong". */
    mark?: 'check' | 'cross'
  }[]
}>()

const MARKS = { check: 'M5 12.5l4.5 4.5L19 7.5', cross: 'M6 6l12 12M18 6L6 18' }

/** The chosen value, or the first one when the stored value is none of them. */
function isTabStop(index: number) {
  const chosen = props.options.findIndex((option) => option.value === model.value)
  return index === Math.max(chosen, 0)
}

function onKeydown(event: KeyboardEvent) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  if (!step) return
  event.preventDefault()
  const count = props.options.length
  const chosen = props.options.findIndex((option) => option.value === model.value)
  const next = (Math.max(chosen, 0) + step + count) % count
  model.value = props.options[next].value
  const buttons = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
    '[role="radio"]',
  )
  buttons[next]?.focus()
}
</script>

<template>
  <div role="radiogroup" class="flex flex-wrap gap-1 rounded-btn bg-sand p-1" @keydown="onKeydown">
    <button
      v-for="(option, index) in options"
      :key="String(option.value)"
      type="button"
      role="radio"
      :aria-checked="option.value === model"
      :tabindex="isTabStop(index) ? 0 : -1"
      class="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-cell px-3 text-sm whitespace-nowrap aria-checked:bg-white aria-checked:font-bold aria-checked:text-ink aria-[checked=false]:font-medium aria-[checked=false]:text-ink-muted aria-[checked=false]:hover:text-ink"
      @click="model = option.value"
    >
      <svg v-if="option.mark" v-bind="iconAttrs" stroke-width="3" class="size-4 flex-none">
        <path :d="MARKS[option.mark]" />
      </svg>
      {{ option.label }}
    </button>
  </div>
</template>

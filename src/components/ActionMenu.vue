<script setup lang="ts">
// A "more actions" button that opens a menu of links and actions.
// Keyboard: Enter, Space or the arrows open it; the arrows, Home and End move
// between items; Escape closes it and returns to the button; Tab closes it.
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

export interface ActionMenuItem {
  key: string
  label: string
  /** The `d` of a 24×24 stroked icon. */
  icon: string
  /** A link; without it the item is a button that emits `select`. */
  to?: RouteLocationRaw
  /** A destructive action: shown in red. */
  danger?: boolean
  /** Draws a divider above the item. */
  separated?: boolean
}

defineProps<{
  /** Accessible name of the button, for example "More actions for Capitals". */
  label: string
  items: ActionMenuItem[]
}>()

const emit = defineEmits<{ select: [key: string] }>()

const open = ref(false)
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const menu = ref<HTMLElement>()
const menuId = useId()

function menuItems(): HTMLElement[] {
  return Array.from(menu.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
}

async function show(focus: 'first' | 'last' = 'first') {
  open.value = true
  await nextTick()
  menuItems()
    .at(focus === 'first' ? 0 : -1)
    ?.focus()
}

function close(returnFocus = false) {
  open.value = false
  if (returnFocus) trigger.value?.focus()
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  void show(event.key === 'ArrowDown' ? 'first' : 'last')
}

function onMenuKeydown(event: KeyboardEvent) {
  const all = menuItems()
  const current = all.indexOf(document.activeElement as HTMLElement)
  let next: number
  switch (event.key) {
    case 'ArrowDown':
      next = (current + 1) % all.length
      break
    case 'ArrowUp':
      next = (current - 1 + all.length) % all.length
      break
    case 'Home':
      next = 0
      break
    case 'End':
      next = all.length - 1
      break
    case 'Escape':
      event.preventDefault()
      close(true)
      return
    case 'Tab':
      // Focus moves on by itself, from the item it was on.
      close()
      return
    default:
      return
  }
  event.preventDefault()
  all[next]?.focus()
}

function select(key: string) {
  // Focus goes back to the button first, so a dialog opened by the action
  // can return to it when it closes.
  close(true)
  emit('select', key)
}

function onOutsidePointer(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) close()
}

watch(open, (isOpen) => {
  if (isOpen) document.addEventListener('pointerdown', onOutsidePointer)
  else document.removeEventListener('pointerdown', onOutsidePointer)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsidePointer))

const itemClass =
  'flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-btn px-3 text-left text-[15px] font-medium'
</script>

<template>
  <div ref="root" class="relative">
    <button
      ref="trigger"
      type="button"
      class="flex size-11 cursor-pointer items-center justify-center rounded-btn text-ink hover:bg-sand"
      :class="{ 'bg-sand': open }"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      :aria-label="label"
      @click="open ? close() : show()"
      @keydown="onTriggerKeydown"
    >
      <svg class="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="12" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="19" cy="12" r="1.8" />
      </svg>
    </button>
    <div
      v-if="open"
      :id="menuId"
      ref="menu"
      role="menu"
      :aria-label="label"
      class="absolute top-full right-0 z-10 mt-1.5 flex w-50 flex-col rounded-row border border-line bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(28,27,31,0.35)]"
      @keydown="onMenuKeydown"
    >
      <template v-for="item in items" :key="item.key">
        <div v-if="item.separated" class="mx-1.5 my-1 h-px bg-line" role="separator" />
        <component
          :is="item.to ? RouterLink : 'button'"
          v-bind="item.to ? { to: item.to } : { type: 'button' }"
          role="menuitem"
          tabindex="-1"
          :class="[itemClass, item.danger ? 'text-danger hover:bg-danger-soft' : 'hover:bg-sand']"
          @click="item.to ? close() : select(item.key)"
        >
          <svg
            class="size-4.5 flex-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path :d="item.icon" />
          </svg>
          {{ item.label }}
        </component>
      </template>
    </div>
  </div>
</template>

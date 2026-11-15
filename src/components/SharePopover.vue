<script setup lang="ts">
// The Share button of the editor and the floating panel it opens, with the
// link sharing and the downloads. The panel is placed against the nearest
// positioned ancestor (the top bar), under its right edge.
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Activity } from '@/core/types'
import { iconAttrs, secondaryButtonClass } from './editorStyles'
import ExportPanel from './ExportPanel.vue'
import SharePanel from './SharePanel.vue'

defineProps<{ activity: Activity }>()
const { t } = useI18n()

const open = ref(false)
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const panel = ref<HTMLElement>()
const panelId = useId()

async function toggle() {
  open.value = !open.value
  if (!open.value) return
  await nextTick()
  panel.value?.focus()
}

/** Closes the panel and gives the focus back to the button that opened it. */
function close() {
  if (!open.value) return
  open.value = false
  trigger.value?.focus()
}

function onPointerDown(event: PointerEvent) {
  // A press elsewhere closes it; the focus goes wherever was pressed.
  if (open.value && !root.value?.contains(event.target as Node)) open.value = false
}

onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="root" class="flex" @keydown.esc="close">
    <button
      ref="trigger"
      type="button"
      :class="secondaryButtonClass"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="toggle"
    >
      <svg v-bind="iconAttrs" class="size-4.5">
        <circle cx="6" cy="12" r="2.5" />
        <circle cx="18" cy="6" r="2.5" />
        <circle cx="18" cy="18" r="2.5" />
        <path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8" />
      </svg>
      {{ t('share.share') }}
    </button>

    <!-- Kept in the page while closed, so what was typed in it is not lost. -->
    <div
      v-show="open"
      :id="panelId"
      ref="panel"
      role="dialog"
      :aria-label="t('share.share')"
      tabindex="-1"
      class="absolute top-full right-4 z-20 mt-2 flex outline-none max-h-[calc(100vh-6rem)] w-100 max-w-[calc(100%-2rem)] flex-col gap-4 overflow-y-auto rounded-card border border-line bg-white p-5 shadow-[0_24px_60px_-24px_rgb(28_27_31/0.4)] sm:right-6"
    >
      <div class="flex items-center justify-between gap-3">
        <span class="font-display text-xl font-bold">{{ t('share.share') }}</span>
        <button
          type="button"
          class="flex size-11 flex-none cursor-pointer items-center justify-center rounded-btn bg-sand text-ink"
          :aria-label="t('share.close')"
          @click="close"
        >
          <svg v-bind="iconAttrs" class="size-4.5"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <SharePanel :activity="activity" />
      <ExportPanel :activity="activity" />
    </div>
  </div>
</template>

<script setup lang="ts">
// Asks for confirmation before a destructive action.
// It is a native modal <dialog>: the browser keeps focus inside it, makes the
// rest of the page inert and closes it with Escape. Focus starts on "cancel"
// and returns to whatever had it before the dialog opened.
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

const props = defineProps<{
  open: boolean
  title: string
  confirmLabel: string
  cancelLabel: string
  /** The action is running: both buttons wait. */
  busy?: boolean
  /** Disables only the confirm button (for example, until a phrase is typed). */
  confirmDisabled?: boolean
}>()

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const dialog = ref<HTMLDialogElement>()
const titleId = useId()
const bodyId = useId()
let returnTo: HTMLElement | null = null

function sync(open: boolean) {
  const element = dialog.value
  if (!element || element.open === open) return
  if (open) {
    returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element.showModal()
  } else {
    element.close()
    if (returnTo?.isConnected) returnTo.focus()
    returnTo = null
  }
}

/** Escape: the parent decides, so the dialog cannot close mid-action. */
function onCancel(event: Event) {
  event.preventDefault()
  if (!props.busy) emit('cancel')
}

/** A click on the backdrop lands on the dialog element itself. */
function onClick(event: MouseEvent) {
  if (event.target === dialog.value && !props.busy) emit('cancel')
}

onMounted(() => sync(props.open))
watch(() => props.open, sync, { flush: 'post' })
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <dialog
    ref="dialog"
    role="alertdialog"
    :aria-labelledby="titleId"
    :aria-describedby="bodyId"
    class="m-auto w-105 max-w-[calc(100%-2rem)] rounded-[20px] bg-white p-0 text-ink backdrop:bg-ink/45"
    @cancel="onCancel"
    @click="onClick"
  >
    <div class="flex flex-col gap-4 p-6">
      <span
        class="flex size-11 items-center justify-center rounded-xl bg-danger-soft text-danger"
        aria-hidden="true"
      >
        <svg
          class="size-5.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
        </svg>
      </span>
      <div class="flex flex-col gap-1.5">
        <h2 :id="titleId" class="font-display text-xl font-bold wrap-break-word">{{ title }}</h2>
        <div :id="bodyId" class="text-[15px] leading-normal text-ink-muted">
          <slot />
        </div>
      </div>
      <div class="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          autofocus
          class="min-h-11 cursor-pointer rounded-btn border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink hover:border-ink disabled:cursor-wait disabled:opacity-60"
          :disabled="busy"
          @click="emit('cancel')"
        >
          {{ cancelLabel }}
        </button>
        <button
          type="button"
          class="min-h-11 cursor-pointer rounded-btn bg-danger px-4 text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="busy || confirmDisabled"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </dialog>
</template>

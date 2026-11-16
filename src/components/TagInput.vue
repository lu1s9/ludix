<script setup lang="ts">
// A list of short texts written as tags: type one and press Enter (or a
// comma), or paste several at once. The list itself belongs to the parent,
// which decides what fits. The box around the tags shows the focus of the
// field inside it.
import { ref } from 'vue'
import { iconAttrs, noticeIconPath } from './editorStyles'
import { hasSeveralTags, splitTags } from './tagInput'

defineProps<{
  tags: {
    id: string
    text: string
    /** Marks the tag in amber; the parent explains why next to the field. */
    warning?: boolean
    /** Id of the tag in the page, to bring it into view. */
    domId?: string
  }[]
  /** Id of the text field, for its label. */
  inputId: string
  placeholder: string
  /** Label of the button that removes a tag, for example "Remove SUN". */
  removeLabel: (text: string) => string
  /** No more tags fit: the field stops taking text. */
  full?: boolean
}>()

const emit = defineEmits<{ add: [texts: string[]]; remove: [id: string] }>()

const draft = ref('')
const field = ref<HTMLInputElement>()

function commit() {
  const texts = splitTags(draft.value)
  draft.value = ''
  if (texts.length > 0) emit('add', texts)
}

function onKeydown(event: KeyboardEvent) {
  // Not while a letter is being composed (accents, other writing systems).
  if (event.isComposing) return
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault()
    commit()
  }
}

function onPaste(event: ClipboardEvent) {
  const pasted = event.clipboardData?.getData('text') ?? ''
  // A single word is pasted into the field as usual, to keep editing it.
  if (!hasSeveralTags(pasted)) return
  event.preventDefault()
  draft.value += pasted
  commit()
}
</script>

<template>
  <ul
    class="flex cursor-text flex-wrap gap-2 rounded-btn border border-line-strong bg-white p-2 focus-within:border-ink focus-within:shadow-[0_0_0_3px_var(--color-sand)]"
    @click.self="field?.focus()"
  >
    <li
      v-for="tag in tags"
      :id="tag.domId"
      :key="tag.id"
      class="flex min-h-11 max-w-full items-center gap-1 rounded-full pl-3.5 text-sm font-semibold"
      :class="tag.warning ? 'bg-warn-soft text-warn' : 'bg-sand text-ink'"
    >
      <svg v-if="tag.warning" v-bind="iconAttrs" class="size-4 flex-none">
        <path :d="noticeIconPath" />
      </svg>
      <span class="min-w-0 break-words">{{ tag.text }}</span>
      <button
        type="button"
        class="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-white/70"
        :aria-label="removeLabel(tag.text)"
        :title="removeLabel(tag.text)"
        @click="emit('remove', tag.id)"
      >
        <svg v-bind="iconAttrs" class="size-4"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </li>
    <li class="flex min-w-0 flex-[1_1_10rem]">
      <input
        :id="inputId"
        ref="field"
        v-model="draft"
        type="text"
        :placeholder="placeholder"
        :disabled="full"
        class="min-h-11 w-full min-w-0 border-0 bg-transparent px-1.5 text-[15px] text-ink placeholder:text-ink-faint focus-visible:outline-none disabled:cursor-not-allowed"
        @keydown="onKeydown"
        @paste="onPaste"
        @blur="commit"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
// A text field that edits one language of a LocalizedText.
// Extra attributes (id, placeholder, aria-label…) go to the field itself.
import type { Locale, LocalizedText } from '@/core/types'
import { inputClass, titleInputClass } from './editorStyles'

const text = defineModel<LocalizedText>({ required: true })
const props = defineProps<{
  locale: Locale
  /** A text area instead of a single line. */
  multiline?: boolean
  /** The large field of the activity title, edited in place. */
  display?: boolean
}>()

function update(event: Event) {
  const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value
  text.value = { ...text.value, [props.locale]: value }
}
</script>

<template>
  <textarea
    v-if="multiline"
    rows="2"
    :class="inputClass"
    :value="text[locale] ?? ''"
    @input="update"
  />
  <input
    v-else
    type="text"
    :class="display ? titleInputClass : inputClass"
    :value="text[locale] ?? ''"
    @input="update"
  />
</template>

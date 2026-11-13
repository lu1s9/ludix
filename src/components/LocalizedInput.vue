<script setup lang="ts">
// A text field that edits one language of a LocalizedText.
// Extra attributes (id, placeholder, aria-label…) go to the <input>.
import type { Locale, LocalizedText } from '@/core/types'
import { inputClass } from './editorStyles'

const text = defineModel<LocalizedText>({ required: true })
const props = defineProps<{ locale: Locale }>()

function update(event: Event) {
  text.value = { ...text.value, [props.locale]: (event.target as HTMLInputElement).value }
}
</script>

<template>
  <input type="text" :class="inputClass" :value="text[locale] ?? ''" @input="update" />
</template>

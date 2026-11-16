<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { compressImage } from '@/core/images'
import { dangerButtonClass, fileLabelFocusClass, linkButtonClass } from './editorStyles'

/** The image as a data URI, or undefined when there is none. */
const image = defineModel<string | undefined>({ required: true })
const { t } = useI18n()
/** The name of the file that could not be read, if the last one failed. */
const failedName = ref<string>()

async function pick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  failedName.value = undefined
  try {
    image.value = await compressImage(file)
  } catch {
    // The same file would fail again: no retry, the message asks for another format.
    failedName.value = file.name
  } finally {
    // Lets the same file be picked again.
    input.value = ''
  }
}
</script>

<template>
  <div>
    <div v-if="image" class="flex items-end gap-3">
      <img :src="image" alt="" class="max-h-24 rounded-cell border border-line" />
      <button type="button" :class="dangerButtonClass" @click="image = undefined">
        {{ t('image.remove') }}
      </button>
    </div>
    <label v-else :class="[linkButtonClass, fileLabelFocusClass]">
      {{ t('image.add') }}
      <input type="file" accept="image/*" class="sr-only" @change="pick" />
    </label>
    <p v-if="failedName" class="mt-1 text-sm text-danger" role="alert">
      {{ t('image.error', { name: failedName }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { compressImage } from '@/core/images'
import { dangerButtonClass, linkButtonClass } from './editorStyles'

/** The image as a data URI, or undefined when there is none. */
const image = defineModel<string | undefined>({ required: true })
const { t } = useI18n()
const failed = ref(false)

async function pick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  failed.value = false
  try {
    image.value = await compressImage(file)
  } catch {
    failed.value = true
  } finally {
    // Lets the same file be picked again.
    input.value = ''
  }
}
</script>

<template>
  <div>
    <div v-if="image" class="flex items-end gap-3">
      <img :src="image" alt="" class="max-h-24 rounded-md border border-slate-200" />
      <button type="button" :class="dangerButtonClass" @click="image = undefined">
        {{ t('image.remove') }}
      </button>
    </div>
    <label v-else :class="[linkButtonClass, 'cursor-pointer focus-within:underline']">
      {{ t('image.add') }}
      <input type="file" accept="image/*" class="sr-only" @change="pick" />
    </label>
    <p v-if="failed" class="mt-1 text-sm text-red-700" role="alert">{{ t('image.error') }}</p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { addBlockClass, cardClass, dangerButtonClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import type { Locale, MemoryContent } from '@/core/types'
import { createPair } from './defaults'

const content = defineModel<MemoryContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <div class="space-y-6">
    <p class="text-sm text-slate-600">{{ t('memory.hint') }}</p>

    <section
      v-for="(pair, index) in content.pairs"
      :key="pair.id"
      :class="cardClass"
      :aria-label="t('memory.pair', { n: index + 1 })"
    >
      <div class="flex items-center justify-between gap-3">
        <h3 class="font-semibold">{{ t('memory.pair', { n: index + 1 }) }}</h3>
        <button type="button" :class="dangerButtonClass" @click="content.pairs.splice(index, 1)">
          {{ t('memory.remove') }}
        </button>
      </div>
      <div class="mt-3 grid gap-4 sm:grid-cols-2">
        <div v-for="side in ['first', 'second'] as const" :key="side">
          <label :for="`${side}-${pair.id}`" class="text-sm font-medium text-slate-700">
            {{ t(`memory.${side}`) }}
          </label>
          <LocalizedInput
            :id="`${side}-${pair.id}`"
            v-model="pair[side].text"
            :locale="locale"
            class="mt-1"
            :placeholder="t('memory.textPlaceholder')"
          />
          <ImagePicker v-model="pair[side].image" class="mt-2" />
        </div>
      </div>
    </section>

    <button type="button" :class="addBlockClass" @click="content.pairs.push(createPair())">
      {{ t('memory.add') }}
    </button>
  </div>
</template>

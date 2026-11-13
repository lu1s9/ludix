<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { addBlockClass, cardClass, dangerButtonClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import type { Locale, MatchingContent } from '@/core/types'
import { createPair } from './defaults'

const content = defineModel<MatchingContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <div class="space-y-6">
    <section
      v-for="(pair, index) in content.pairs"
      :key="pair.id"
      :class="cardClass"
      :aria-label="t('matching.pair', { n: index + 1 })"
    >
      <div class="flex items-center justify-between gap-3">
        <h3 class="font-semibold">{{ t('matching.pair', { n: index + 1 }) }}</h3>
        <button type="button" :class="dangerButtonClass" @click="content.pairs.splice(index, 1)">
          {{ t('matching.remove') }}
        </button>
      </div>
      <div class="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label :for="`prompt-${pair.id}`" class="text-sm font-medium text-slate-700">
            {{ t('matching.prompt') }}
          </label>
          <LocalizedInput
            :id="`prompt-${pair.id}`"
            v-model="pair.prompt"
            :locale="locale"
            class="mt-1"
            :placeholder="t('matching.promptPlaceholder')"
          />
          <ImagePicker v-model="pair.image" class="mt-2" />
        </div>
        <div>
          <label :for="`match-${pair.id}`" class="text-sm font-medium text-slate-700">
            {{ t('matching.match') }}
          </label>
          <LocalizedInput
            :id="`match-${pair.id}`"
            v-model="pair.match"
            :locale="locale"
            class="mt-1"
            :placeholder="t('matching.matchPlaceholder')"
          />
        </div>
      </div>
    </section>

    <button type="button" :class="addBlockClass" @click="content.pairs.push(createPair())">
      {{ t('matching.add') }}
    </button>
  </div>
</template>

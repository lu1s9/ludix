<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { fieldLabelClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import type { Locale, MemoryContent } from '@/core/types'
import { createPair } from './defaults'

const content = defineModel<MemoryContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <BlockList
    :title="t('memory.items')"
    :items="content.pairs"
    :item-label="(n) => t('memory.pair', { n })"
    :remove-label="(n) => t('memory.remove', { n })"
    :add-label="t('memory.add')"
    labelled
    @add="content.pairs.push(createPair())"
    @remove="content.pairs.splice($event, 1)"
  >
    <template #hint>
      <p class="mt-2 text-sm text-ink-muted">{{ t('memory.hint') }}</p>
    </template>
    <template #default="{ item: pair }">
      <div class="flex flex-wrap gap-3">
        <div v-for="side in ['first', 'second'] as const" :key="side" class="flex-[1_1_13rem]">
          <label :for="`${side}-${pair.id}`" :class="fieldLabelClass">
            {{ t(`memory.${side}`) }}
          </label>
          <LocalizedInput
            :id="`${side}-${pair.id}`"
            v-model="pair[side].text"
            :locale="locale"
            class="mt-1"
            :placeholder="t('memory.textPlaceholder')"
          />
          <ImagePicker v-model="pair[side].image" class="mt-1" />
        </div>
      </div>
    </template>
  </BlockList>
</template>

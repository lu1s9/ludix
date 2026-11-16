<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import BulkImageDrop from '@/components/BulkImageDrop.vue'
import { fieldLabelClass, fieldNoteClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import { useBulkImages } from '@/composables/useBulkImages'
import { isMemoryPairBlank } from '@/core/incomplete'
import { LIMITS } from '@/core/limits'
import type { Locale, MemoryContent } from '@/core/types'
import { createPair } from './defaults'

const content = defineModel<MemoryContent>({ required: true })
const props = defineProps<{ locale: Locale }>()

const { t } = useI18n()
const limits = LIMITS.memory

// Many images at once: each one is the first card of a new pair, and the name
// of its file the text of the second card, in the language being written.
const bulk = useBulkImages({
  list: () => content.value.pairs,
  isBlank: isMemoryPairBlank,
  max: limits.items.max,
  create(image, text) {
    const pair = createPair()
    pair.first.image = image
    if (text) pair.second.text = { [props.locale]: text }
    return pair
  },
})
</script>

<template>
  <BlockList
    :title="t('memory.items')"
    :items="content.pairs"
    :item-label="(n) => t('memory.pair', { n })"
    :remove-label="(n) => t('memory.remove', { n })"
    :add-label="t('memory.add')"
    :limit="{ max: limits.items.max, unit: t('limits.units.pairs') }"
    labelled
    thumbnails
    :fresh="{ ids: bulk.addedIds.value, label: t('bulk.new') }"
    @add="content.pairs.push(createPair())"
    @remove="content.pairs.splice($event, 1)"
  >
    <template #hint>
      <p class="mt-2 text-sm text-ink-muted">{{ t('memory.hint') }}</p>
      <BulkImageDrop :bulk="bulk" type="memory" :unit="t('limits.units.pairs')" class="mt-3" />
    </template>
    <template #default="{ item: pair, incomplete }">
      <div class="flex flex-wrap gap-3">
        <div v-for="side in ['first', 'second'] as const" :key="side" class="flex-[1_1_13rem]">
          <label :for="`${side}-${pair.id}`" :class="fieldLabelClass">
            {{ t(`memory.${side}`) }}
          </label>
          <ImagePicker
            v-model="pair[side].image"
            v-model:alt="pair[side].imageAlt"
            :locale="locale"
            compact
            class="mt-1"
          >
            <!-- Only the first card is needed: an empty second one is a copy of it. -->
            <LocalizedInput
              :id="`${side}-${pair.id}`"
              v-model="pair[side].text"
              :locale="locale"
              :max="limits.text.card"
              :missing="
                side === 'first' && !pair.first.image && !incomplete
                  ? t('memory.firstMissing')
                  : undefined
              "
              :placeholder="t('memory.textPlaceholder')"
            />
          </ImagePicker>
        </div>
      </div>
      <p v-if="incomplete" :class="[fieldNoteClass, 'mt-2']">{{ t('memory.firstMissing') }}</p>
    </template>
  </BlockList>
</template>

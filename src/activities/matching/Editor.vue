<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { fieldLabelClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import type { Locale, MatchingContent } from '@/core/types'
import { createPair } from './defaults'

const content = defineModel<MatchingContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <BlockList
    :title="t('matching.items')"
    :items="content.pairs"
    :item-label="(n) => t('matching.pair', { n })"
    :remove-label="(n) => t('matching.remove', { n })"
    :add-label="t('matching.add')"
    labelled
    @add="content.pairs.push(createPair())"
    @remove="content.pairs.splice($event, 1)"
  >
    <template #default="{ item: pair }">
      <div class="flex flex-wrap gap-3">
        <div class="flex-[1_1_13rem]">
          <label :for="`prompt-${pair.id}`" :class="fieldLabelClass">
            {{ t('matching.prompt') }}
          </label>
          <LocalizedInput
            :id="`prompt-${pair.id}`"
            v-model="pair.prompt"
            :locale="locale"
            class="mt-1"
            :placeholder="t('matching.promptPlaceholder')"
          />
          <ImagePicker v-model="pair.image" class="mt-1" />
        </div>
        <div class="flex-[1_1_13rem]">
          <label :for="`match-${pair.id}`" :class="fieldLabelClass">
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
    </template>
  </BlockList>
</template>

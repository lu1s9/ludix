<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import BulkImageDrop from '@/components/BulkImageDrop.vue'
import { fieldLabelClass, fieldNoteClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import { useBulkImages } from '@/composables/useBulkImages'
import { resolveText } from '@/core/activity'
import { isMatchingPairBlank } from '@/core/incomplete'
import { LIMITS } from '@/core/limits'
import type { Locale, MatchingContent } from '@/core/types'
import { createPair, type Pair } from './defaults'

const content = defineModel<MatchingContent>({ required: true })
const props = defineProps<{ locale: Locale }>()

const { t } = useI18n()
const limits = LIMITS.matching

// Many images at once: each one is the image of the item of a new pair, and
// the name of its file the text of its match, in the language being written.
const bulk = useBulkImages({
  list: () => content.value.pairs,
  isBlank: isMatchingPairBlank,
  max: limits.items.max,
  create(image, text) {
    const pair = createPair()
    pair.image = image
    if (text) pair.match = { [props.locale]: text }
    return pair
  },
})

/** What an incomplete pair lacks, said in the block itself. */
function reasons(pair: Pair): string[] {
  const list: string[] = []
  if (!resolveText(pair.prompt, props.locale) && !pair.image) list.push(t('matching.promptMissing'))
  if (!resolveText(pair.match, props.locale)) list.push(t('matching.matchMissing'))
  return list
}
</script>

<template>
  <BlockList
    :title="t('matching.items')"
    :items="content.pairs"
    :item-label="(n) => t('matching.pair', { n })"
    :remove-label="(n) => t('matching.remove', { n })"
    :add-label="t('matching.add')"
    :limit="{ max: limits.items.max, unit: t('limits.units.pairs') }"
    labelled
    thumbnails
    :fresh="{ ids: bulk.addedIds.value, label: t('bulk.new') }"
    @add="content.pairs.push(createPair())"
    @remove="content.pairs.splice($event, 1)"
  >
    <template #hint>
      <BulkImageDrop :bulk="bulk" type="matching" :unit="t('limits.units.pairs')" class="mt-3" />
    </template>
    <template #default="{ item: pair, incomplete }">
      <div class="flex flex-wrap gap-3">
        <div class="flex-[1_1_15rem]">
          <label :for="`prompt-${pair.id}`" :class="fieldLabelClass">
            {{ t('matching.prompt') }}
          </label>
          <ImagePicker
            v-model="pair.image"
            v-model:alt="pair.imageAlt"
            :locale="locale"
            compact
            class="mt-1"
          >
            <!-- An incomplete block says what it lacks below; the field does not repeat it. -->
            <LocalizedInput
              :id="`prompt-${pair.id}`"
              v-model="pair.prompt"
              :locale="locale"
              :max="limits.text.item"
              :missing="pair.image || incomplete ? undefined : t('matching.promptMissing')"
              :placeholder="t('matching.promptPlaceholder')"
            />
          </ImagePicker>
        </div>
        <div class="flex-[1_1_11rem]">
          <label :for="`match-${pair.id}`" :class="fieldLabelClass">
            {{ t('matching.match') }}
          </label>
          <div class="mt-1 pt-2.5">
            <LocalizedInput
              :id="`match-${pair.id}`"
              v-model="pair.match"
              :locale="locale"
              :max="limits.text.pair"
              :missing="incomplete ? undefined : t('matching.matchMissing')"
              :placeholder="t('matching.matchPlaceholder')"
            />
          </div>
        </div>
      </div>
      <ul v-if="incomplete" class="mt-2 space-y-1">
        <li v-for="reason in reasons(pair)" :key="reason" :class="fieldNoteClass">{{ reason }}</li>
      </ul>
    </template>
  </BlockList>
</template>

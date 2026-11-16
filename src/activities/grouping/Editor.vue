<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { linkButtonClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LimitIndicator from '@/components/LimitIndicator.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import RemoveButton from '@/components/RemoveButton.vue'
import { LIMITS } from '@/core/limits'
import type { GroupingContent, Locale } from '@/core/types'
import { createGroup, createItem } from './defaults'

const content = defineModel<GroupingContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
const limits = LIMITS.grouping

/** The limit of items is for the whole activity, not for each group. */
const itemCount = computed(() =>
  content.value.groups.reduce((sum, group) => sum + group.items.length, 0),
)
const itemsFull = computed(() => itemCount.value >= limits.items.max)
</script>

<template>
  <BlockList
    :title="t('grouping.items')"
    :items="content.groups"
    :item-label="(n) => t('grouping.group', { n })"
    :remove-label="(n) => t('grouping.removeGroup', { n })"
    :add-label="t('grouping.addGroup')"
    :limit="{ max: limits.groups.max, unit: t('limits.units.groups') }"
    @add="content.groups.push(createGroup())"
    @remove="content.groups.splice($event, 1)"
  >
    <template #hint>
      <LimitIndicator
        class="mt-3"
        :count="itemCount"
        :max="limits.items.max"
        :unit="t('limits.units.items')"
      />
    </template>
    <template #default="{ item: group, index }">
      <LocalizedInput
        v-model="group.name"
        :locale="locale"
        :max="limits.text.group"
        :missing="t('grouping.nameMissing')"
        :placeholder="t('grouping.namePlaceholder')"
        :aria-label="t('grouping.group', { n: index + 1 })"
      />

      <ul class="mt-2 space-y-1.5">
        <li v-for="(item, itemIndex) in group.items" :key="item.id">
          <ImagePicker v-model="item.image" v-model:alt="item.imageAlt" :locale="locale" compact>
            <div class="flex items-start gap-2">
              <LocalizedInput
                v-model="item.text"
                :locale="locale"
                :max="limits.text.item"
                :missing="item.image ? undefined : t('grouping.itemMissing')"
                :placeholder="t('grouping.itemPlaceholder', { n: itemIndex + 1 })"
                :aria-label="t('grouping.itemPlaceholder', { n: itemIndex + 1 })"
              />
              <RemoveButton
                :label="t('grouping.removeItem', { n: itemIndex + 1 })"
                @click="group.items.splice(itemIndex, 1)"
              />
            </div>
          </ImagePicker>
        </li>
      </ul>
      <button
        type="button"
        :class="[linkButtonClass, 'mt-1']"
        :disabled="itemsFull"
        @click="group.items.push(createItem())"
      >
        {{
          itemsFull
            ? t('limits.full', { max: limits.items.max, items: t('limits.units.items') })
            : t('grouping.addItem')
        }}
      </button>
    </template>
  </BlockList>
</template>

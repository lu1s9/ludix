<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { linkButtonClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import RemoveButton from '@/components/RemoveButton.vue'
import type { GroupingContent, Locale } from '@/core/types'
import { createGroup, createItem } from './defaults'

const content = defineModel<GroupingContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <BlockList
    :title="t('grouping.items')"
    :items="content.groups"
    :item-label="(n) => t('grouping.group', { n })"
    :remove-label="(n) => t('grouping.removeGroup', { n })"
    :add-label="t('grouping.addGroup')"
    @add="content.groups.push(createGroup())"
    @remove="content.groups.splice($event, 1)"
  >
    <template #default="{ item: group, index }">
      <LocalizedInput
        v-model="group.name"
        :locale="locale"
        :placeholder="t('grouping.namePlaceholder')"
        :aria-label="t('grouping.group', { n: index + 1 })"
      />

      <ul class="mt-2 space-y-1.5">
        <li v-for="(item, itemIndex) in group.items" :key="item.id">
          <div class="flex items-center gap-2.5">
            <LocalizedInput
              v-model="item.text"
              :locale="locale"
              :placeholder="t('grouping.itemPlaceholder', { n: itemIndex + 1 })"
              :aria-label="t('grouping.itemPlaceholder', { n: itemIndex + 1 })"
            />
            <RemoveButton
              :label="t('grouping.removeItem', { n: itemIndex + 1 })"
              @click="group.items.splice(itemIndex, 1)"
            />
          </div>
          <ImagePicker v-model="item.image" />
        </li>
      </ul>
      <button
        type="button"
        :class="[linkButtonClass, 'mt-1']"
        @click="group.items.push(createItem())"
      >
        {{ t('grouping.addItem') }}
      </button>
    </template>
  </BlockList>
</template>

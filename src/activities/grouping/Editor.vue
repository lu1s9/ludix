<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import {
  addBlockClass,
  cardClass,
  dangerButtonClass,
  linkButtonClass,
} from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import type { GroupingContent, Locale } from '@/core/types'
import { createGroup, createItem } from './defaults'

const content = defineModel<GroupingContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <div class="space-y-6">
    <section
      v-for="(group, groupIndex) in content.groups"
      :key="group.id"
      :class="cardClass"
      :aria-label="t('grouping.group', { n: groupIndex + 1 })"
    >
      <div class="flex items-center justify-between gap-3">
        <label :for="`group-${group.id}`" class="font-semibold">
          {{ t('grouping.group', { n: groupIndex + 1 }) }}
        </label>
        <button
          type="button"
          :class="dangerButtonClass"
          @click="content.groups.splice(groupIndex, 1)"
        >
          {{ t('grouping.removeGroup') }}
        </button>
      </div>
      <LocalizedInput
        :id="`group-${group.id}`"
        v-model="group.name"
        :locale="locale"
        class="mt-2"
        :placeholder="t('grouping.namePlaceholder')"
      />

      <ul class="mt-4 space-y-3">
        <li v-for="(item, itemIndex) in group.items" :key="item.id">
          <div class="flex items-center gap-2">
            <LocalizedInput
              v-model="item.text"
              :locale="locale"
              :placeholder="t('grouping.itemPlaceholder', { n: itemIndex + 1 })"
              :aria-label="t('grouping.itemPlaceholder', { n: itemIndex + 1 })"
            />
            <button
              type="button"
              :class="[dangerButtonClass, 'size-8 flex-none']"
              :aria-label="t('grouping.removeItem', { n: itemIndex + 1 })"
              @click="group.items.splice(itemIndex, 1)"
            >
              ✕
            </button>
          </div>
          <ImagePicker v-model="item.image" class="mt-1" />
        </li>
      </ul>
      <button
        type="button"
        :class="[linkButtonClass, 'mt-3']"
        @click="group.items.push(createItem())"
      >
        {{ t('grouping.addItem') }}
      </button>
    </section>

    <button type="button" :class="addBlockClass" @click="content.groups.push(createGroup())">
      {{ t('grouping.addGroup') }}
    </button>
  </div>
</template>

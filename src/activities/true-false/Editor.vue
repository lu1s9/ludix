<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { checkboxClass, checkLabelClass, fieldLabelClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import SegmentedControl from '@/components/SegmentedControl.vue'
import { LIMITS } from '@/core/limits'
import type { Locale, TrueFalseContent } from '@/core/types'
import { createStatement } from './defaults'

const content = defineModel<TrueFalseContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
const limits = LIMITS['true-false']
</script>

<template>
  <div>
    <BlockList
      :title="t('trueFalse.items')"
      :items="content.statements"
      :item-label="(n) => t('trueFalse.statement', { n })"
      :remove-label="(n) => t('trueFalse.remove', { n })"
      :add-label="t('trueFalse.add')"
      :limit="{ max: limits.items.max, unit: t('limits.units.statements') }"
      @add="content.statements.push(createStatement())"
      @remove="content.statements.splice($event, 1)"
    >
      <template #default="{ item: statement, index }">
        <LocalizedInput
          v-model="statement.text"
          :locale="locale"
          :max="limits.text.statement"
          :missing="statement.image ? undefined : t('trueFalse.textMissing')"
          :placeholder="t('trueFalse.placeholder')"
          :aria-label="t('trueFalse.statement', { n: index + 1 })"
        />
        <ImagePicker
          v-model="statement.image"
          v-model:alt="statement.imageAlt"
          :locale="locale"
          class="mt-2"
        />

        <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span :id="`answer-${statement.id}`" :class="fieldLabelClass">
            {{ t('trueFalse.answerLegend') }}
          </span>
          <SegmentedControl
            v-model="statement.answer"
            class="max-w-sm flex-[1_1_15rem]"
            :aria-labelledby="`answer-${statement.id}`"
            :options="[
              { value: true, label: t('trueFalse.true'), mark: 'check' },
              { value: false, label: t('trueFalse.false'), mark: 'cross' },
            ]"
          />
        </div>
      </template>
    </BlockList>

    <label :class="[checkLabelClass, 'mt-4']">
      <input v-model="content.shuffle" type="checkbox" :class="checkboxClass" />
      <span>{{ t('trueFalse.shuffle') }}</span>
    </label>
  </div>
</template>

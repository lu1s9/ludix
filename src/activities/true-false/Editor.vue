<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { checkboxClass, checkLabelClass, fieldLabelClass } from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import type { Locale, TrueFalseContent } from '@/core/types'
import { createStatement } from './defaults'

const content = defineModel<TrueFalseContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <div>
    <BlockList
      :title="t('trueFalse.items')"
      :items="content.statements"
      :item-label="(n) => t('trueFalse.statement', { n })"
      :remove-label="(n) => t('trueFalse.remove', { n })"
      :add-label="t('trueFalse.add')"
      @add="content.statements.push(createStatement())"
      @remove="content.statements.splice($event, 1)"
    >
      <template #default="{ item: statement, index }">
        <LocalizedInput
          v-model="statement.text"
          :locale="locale"
          :placeholder="t('trueFalse.placeholder')"
          :aria-label="t('trueFalse.statement', { n: index + 1 })"
        />
        <ImagePicker v-model="statement.image" class="mt-1" />

        <fieldset class="flex flex-wrap items-center gap-x-5">
          <legend :class="[fieldLabelClass, 'float-left mr-4 flex min-h-11 items-center']">
            {{ t('trueFalse.answerLegend') }}
          </legend>
          <label v-for="value in [true, false]" :key="String(value)" :class="checkLabelClass">
            <input
              v-model="statement.answer"
              type="radio"
              :name="`answer-${statement.id}`"
              :value="value"
              :class="checkboxClass"
            />
            {{ t(value ? 'trueFalse.true' : 'trueFalse.false') }}
          </label>
        </fieldset>
      </template>
    </BlockList>

    <label :class="[checkLabelClass, 'mt-4']">
      <input v-model="content.shuffle" type="checkbox" :class="checkboxClass" />
      <span>{{ t('trueFalse.shuffle') }}</span>
    </label>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import {
  checkboxClass,
  checkLabelClass,
  fieldLabelClass,
  linkButtonClass,
  warningClass,
} from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import RemoveButton from '@/components/RemoveButton.vue'
import type { Locale, MultipleChoiceContent } from '@/core/types'
import { createOption, createQuestion, MIN_OPTIONS } from './defaults'

const content = defineModel<MultipleChoiceContent>({ required: true })
defineProps<{
  /** Language the texts are being written in. */
  locale: Locale
}>()

const { t } = useI18n()
</script>

<template>
  <div>
    <BlockList
      :title="t('multipleChoice.items')"
      :items="content.questions"
      :item-label="(n) => t('multipleChoice.question', { n })"
      :remove-label="(n) => t('multipleChoice.removeQuestion', { n })"
      :add-label="t('multipleChoice.addQuestion')"
      @add="content.questions.push(createQuestion())"
      @remove="content.questions.splice($event, 1)"
    >
      <template #default="{ item: question, index }">
        <LocalizedInput
          v-model="question.prompt"
          :locale="locale"
          :placeholder="t('multipleChoice.promptPlaceholder')"
          :aria-label="t('multipleChoice.question', { n: index + 1 })"
        />
        <ImagePicker v-model="question.image" class="mt-1" />

        <fieldset class="mt-1">
          <legend :class="fieldLabelClass">{{ t('multipleChoice.optionsLegend') }}</legend>
          <ul class="mt-1 space-y-1.5">
            <li
              v-for="(option, optionIndex) in question.options"
              :key="option.id"
              class="flex items-center gap-2.5"
            >
              <input
                v-model="option.correct"
                type="checkbox"
                :class="checkboxClass"
                :aria-label="t('multipleChoice.markCorrect', { n: optionIndex + 1 })"
              />
              <LocalizedInput
                v-model="option.text"
                :locale="locale"
                :placeholder="t('multipleChoice.optionPlaceholder', { n: optionIndex + 1 })"
                :aria-label="t('multipleChoice.optionPlaceholder', { n: optionIndex + 1 })"
              />
              <RemoveButton
                :label="t('multipleChoice.removeOption', { n: optionIndex + 1 })"
                :disabled="question.options.length <= MIN_OPTIONS"
                @click="question.options.splice(optionIndex, 1)"
              />
            </li>
          </ul>
        </fieldset>

        <p v-if="!question.options.some((option) => option.correct)" :class="warningClass">
          {{ t('multipleChoice.noCorrectOption') }}
        </p>
        <button
          type="button"
          :class="[linkButtonClass, 'mt-1']"
          @click="question.options.push(createOption())"
        >
          {{ t('multipleChoice.addOption') }}
        </button>
      </template>
    </BlockList>

    <label :class="[checkLabelClass, 'mt-4']">
      <input v-model="content.shuffle" type="checkbox" :class="checkboxClass" />
      <span>{{ t('multipleChoice.shuffle') }}</span>
    </label>
  </div>
</template>

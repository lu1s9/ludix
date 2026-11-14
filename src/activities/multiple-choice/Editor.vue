<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import {
  addBlockClass,
  cardClass,
  checkboxClass,
  dangerButtonClass,
  linkButtonClass,
} from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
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
  <div class="space-y-6">
    <section
      v-for="(question, questionIndex) in content.questions"
      :key="question.id"
      :class="cardClass"
      :aria-label="t('multipleChoice.question', { n: questionIndex + 1 })"
    >
      <div class="flex items-center justify-between gap-3">
        <label :for="`prompt-${question.id}`" class="font-semibold">
          {{ t('multipleChoice.question', { n: questionIndex + 1 }) }}
        </label>
        <button
          type="button"
          :class="dangerButtonClass"
          @click="content.questions.splice(questionIndex, 1)"
        >
          {{ t('multipleChoice.removeQuestion') }}
        </button>
      </div>
      <LocalizedInput
        :id="`prompt-${question.id}`"
        v-model="question.prompt"
        :locale="locale"
        class="mt-2"
        :placeholder="t('multipleChoice.promptPlaceholder')"
      />
      <ImagePicker v-model="question.image" class="mt-3" />

      <fieldset class="mt-4">
        <legend class="text-sm font-medium text-slate-700">
          {{ t('multipleChoice.optionsLegend') }}
        </legend>
        <ul class="mt-2 space-y-2">
          <li
            v-for="(option, optionIndex) in question.options"
            :key="option.id"
            class="flex items-center gap-2"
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
            <button
              type="button"
              :class="[dangerButtonClass, 'size-8 flex-none']"
              :disabled="question.options.length <= MIN_OPTIONS"
              :aria-label="t('multipleChoice.removeOption', { n: optionIndex + 1 })"
              @click="question.options.splice(optionIndex, 1)"
            >
              ✕
            </button>
          </li>
        </ul>
      </fieldset>

      <p
        v-if="!question.options.some((option) => option.correct)"
        class="mt-2 text-sm text-amber-800"
      >
        {{ t('multipleChoice.noCorrectOption') }}
      </p>
      <button
        type="button"
        :class="[linkButtonClass, 'mt-3']"
        @click="question.options.push(createOption())"
      >
        {{ t('multipleChoice.addOption') }}
      </button>
    </section>

    <button type="button" :class="addBlockClass" @click="content.questions.push(createQuestion())">
      {{ t('multipleChoice.addQuestion') }}
    </button>

    <label class="flex items-center gap-2">
      <input v-model="content.shuffle" type="checkbox" :class="checkboxClass" />
      <span>{{ t('multipleChoice.shuffle') }}</span>
    </label>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { compressImage } from '@/core/images'
import type { Locale, LocalizedText, MultipleChoiceContent } from '@/core/types'
import { createOption, createQuestion, MIN_OPTIONS, type Question } from './defaults'

const content = defineModel<MultipleChoiceContent>({ required: true })
const props = defineProps<{
  /** Language the texts are being written in. */
  locale: Locale
}>()

const { t } = useI18n()
/** Id of the question whose last image upload failed. */
const failedImage = ref<string>()

function setText(text: LocalizedText, event: Event) {
  text[props.locale] = (event.target as HTMLInputElement).value
}

function removeQuestion(index: number) {
  content.value.questions.splice(index, 1)
}

function removeOption(question: Question, index: number) {
  if (question.options.length > MIN_OPTIONS) question.options.splice(index, 1)
}

async function setImage(question: Question, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  failedImage.value = undefined
  try {
    question.image = await compressImage(file)
  } catch {
    failedImage.value = question.id
  } finally {
    // Lets the same file be picked again.
    input.value = ''
  }
}

const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600'
const linkButtonClass =
  'rounded text-sm font-medium text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
const dangerButtonClass =
  'rounded text-sm font-medium text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline'
</script>

<template>
  <div class="space-y-6">
    <section
      v-for="(question, questionIndex) in content.questions"
      :key="question.id"
      class="rounded-xl border border-slate-200 bg-white p-4"
      :aria-label="t('multipleChoice.question', { n: questionIndex + 1 })"
    >
      <div class="flex items-center justify-between gap-3">
        <label :for="`prompt-${question.id}`" class="font-semibold">
          {{ t('multipleChoice.question', { n: questionIndex + 1 }) }}
        </label>
        <button type="button" :class="dangerButtonClass" @click="removeQuestion(questionIndex)">
          {{ t('multipleChoice.removeQuestion') }}
        </button>
      </div>
      <input
        :id="`prompt-${question.id}`"
        type="text"
        :class="[inputClass, 'mt-2']"
        :value="question.prompt[locale] ?? ''"
        :placeholder="t('multipleChoice.promptPlaceholder')"
        @input="setText(question.prompt, $event)"
      />

      <div class="mt-3">
        <div v-if="question.image" class="flex items-end gap-3">
          <img :src="question.image" alt="" class="max-h-32 rounded-md border border-slate-200" />
          <button type="button" :class="dangerButtonClass" @click="question.image = undefined">
            {{ t('multipleChoice.removeImage') }}
          </button>
        </div>
        <label v-else :class="[linkButtonClass, 'cursor-pointer focus-within:underline']">
          {{ t('multipleChoice.addImage') }}
          <input
            type="file"
            accept="image/*"
            class="sr-only"
            @change="setImage(question, $event)"
          />
        </label>
        <p v-if="failedImage === question.id" class="mt-1 text-sm text-red-700" role="alert">
          {{ t('multipleChoice.imageError') }}
        </p>
      </div>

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
              class="size-5 flex-none accent-indigo-600"
              :aria-label="t('multipleChoice.markCorrect', { n: optionIndex + 1 })"
            />
            <input
              type="text"
              :class="inputClass"
              :value="option.text[locale] ?? ''"
              :placeholder="t('multipleChoice.optionPlaceholder', { n: optionIndex + 1 })"
              :aria-label="t('multipleChoice.optionPlaceholder', { n: optionIndex + 1 })"
              @input="setText(option.text, $event)"
            />
            <button
              type="button"
              :class="[dangerButtonClass, 'flex-none px-1']"
              :disabled="question.options.length <= MIN_OPTIONS"
              :aria-label="t('multipleChoice.removeOption', { n: optionIndex + 1 })"
              @click="removeOption(question, optionIndex)"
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

    <button
      type="button"
      class="w-full rounded-xl border-2 border-dashed border-slate-300 px-4 py-3 font-medium text-indigo-700 hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      @click="content.questions.push(createQuestion())"
    >
      {{ t('multipleChoice.addQuestion') }}
    </button>

    <label class="flex items-center gap-2">
      <input v-model="content.shuffle" type="checkbox" class="size-5 accent-indigo-600" />
      <span>{{ t('multipleChoice.shuffle') }}</span>
    </label>
  </div>
</template>

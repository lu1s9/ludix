<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import {
  checkboxClass,
  checkLabelClass,
  fieldLabelClass,
  fieldNoteClass,
  iconAttrs,
  linkButtonClass,
  warningClass,
} from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import RemoveButton from '@/components/RemoveButton.vue'
import { resolveText } from '@/core/activity'
import { LIMITS } from '@/core/limits'
import type { Locale, MultipleChoiceContent } from '@/core/types'
import { createOption, createQuestion, MIN_OPTIONS } from './defaults'

const content = defineModel<MultipleChoiceContent>({ required: true })
const props = defineProps<{
  /** Language the texts are being written in. */
  locale: Locale
}>()

const { t } = useI18n()
const limits = LIMITS['multiple-choice']

/** What an incomplete question lacks, said in the block itself. */
function reasons(question: MultipleChoiceContent['questions'][number]): string[] {
  const list: string[] = []
  if (!resolveText(question.prompt, props.locale) && !question.image)
    list.push(t('multipleChoice.promptMissing'))
  if (question.options.filter((option) => resolveText(option.text, props.locale)).length < 2)
    list.push(t('multipleChoice.optionsMissing'))
  return list
}
</script>

<template>
  <div>
    <BlockList
      :title="t('multipleChoice.items')"
      :items="content.questions"
      :item-label="(n) => t('multipleChoice.question', { n })"
      :remove-label="(n) => t('multipleChoice.removeQuestion', { n })"
      :add-label="t('multipleChoice.addQuestion')"
      :limit="{ max: limits.items.max, unit: t('limits.units.questions') }"
      @add="content.questions.push(createQuestion())"
      @remove="content.questions.splice($event, 1)"
    >
      <template #default="{ item: question, index, incomplete }">
        <!-- An incomplete block says what it lacks below; the field does not repeat it. -->
        <LocalizedInput
          v-model="question.prompt"
          :locale="locale"
          :max="limits.text.question"
          :missing="question.image || incomplete ? undefined : t('multipleChoice.promptMissing')"
          :placeholder="t('multipleChoice.promptPlaceholder')"
          :aria-label="t('multipleChoice.question', { n: index + 1 })"
        />
        <ImagePicker
          v-model="question.image"
          v-model:alt="question.imageAlt"
          :locale="locale"
          class="mt-2"
        />

        <fieldset class="mt-2">
          <legend :class="fieldLabelClass">{{ t('multipleChoice.optionsLegend') }}</legend>
          <ul class="mt-1 space-y-1.5">
            <li
              v-for="(option, optionIndex) in question.options"
              :key="option.id"
              class="flex items-start gap-2"
            >
              <!-- Filled with a check when correct; the field next to it turns green too. -->
              <button
                type="button"
                class="flex size-11 flex-none cursor-pointer items-center justify-center rounded-btn border-2"
                :class="
                  option.correct
                    ? 'border-green-700 bg-green-700 text-white'
                    : 'border-line-strong bg-white text-line-strong hover:border-ink hover:text-ink-muted'
                "
                :aria-pressed="option.correct"
                :aria-label="t('multipleChoice.markCorrect', { n: optionIndex + 1 })"
                :title="t('multipleChoice.markCorrect', { n: optionIndex + 1 })"
                @click="option.correct = !option.correct"
              >
                <svg v-bind="iconAttrs" stroke-width="3" class="size-5">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </button>
              <LocalizedInput
                v-model="option.text"
                :locale="locale"
                :max="limits.text.option"
                :field-class="option.correct ? 'border-green-300! bg-green-50!' : undefined"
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
        <!-- More options than fit stay as they are; only adding stops. -->
        <button
          type="button"
          :class="[linkButtonClass, 'mt-1 gap-1.5']"
          :disabled="question.options.length >= limits.options.max"
          @click="question.options.push(createOption())"
        >
          <template v-if="question.options.length >= limits.options.max">
            {{ t('limits.full', { max: limits.options.max, items: t('limits.units.options') }) }}
          </template>
          <template v-else>
            {{ t('multipleChoice.addOption') }}
            <span class="font-medium text-ink-faint">
              {{
                t('multipleChoice.optionCount', {
                  count: question.options.length,
                  max: limits.options.max,
                })
              }}
            </span>
          </template>
        </button>
        <ul v-if="incomplete" class="mt-2 space-y-1">
          <li v-for="reason in reasons(question)" :key="reason" :class="fieldNoteClass">
            {{ reason }}
          </li>
        </ul>
      </template>
    </BlockList>

    <label :class="[checkLabelClass, 'mt-4']">
      <input v-model="content.shuffle" type="checkbox" :class="checkboxClass" />
      <span>{{ t('multipleChoice.shuffle') }}</span>
    </label>
  </div>
</template>

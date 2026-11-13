<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import {
  addBlockClass,
  cardClass,
  checkboxClass,
  dangerButtonClass,
} from '@/components/editorStyles'
import ImagePicker from '@/components/ImagePicker.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import type { Locale, TrueFalseContent } from '@/core/types'
import { createStatement } from './defaults'

const content = defineModel<TrueFalseContent>({ required: true })
defineProps<{ locale: Locale }>()

const { t } = useI18n()
</script>

<template>
  <div class="space-y-6">
    <section
      v-for="(statement, index) in content.statements"
      :key="statement.id"
      :class="cardClass"
      :aria-label="t('trueFalse.statement', { n: index + 1 })"
    >
      <div class="flex items-center justify-between gap-3">
        <label :for="`statement-${statement.id}`" class="font-semibold">
          {{ t('trueFalse.statement', { n: index + 1 }) }}
        </label>
        <button
          type="button"
          :class="dangerButtonClass"
          @click="content.statements.splice(index, 1)"
        >
          {{ t('trueFalse.remove') }}
        </button>
      </div>
      <LocalizedInput
        :id="`statement-${statement.id}`"
        v-model="statement.text"
        :locale="locale"
        class="mt-2"
        :placeholder="t('trueFalse.placeholder')"
      />
      <ImagePicker v-model="statement.image" class="mt-3" />

      <fieldset class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <legend class="float-left mr-4 text-sm font-medium text-slate-700">
          {{ t('trueFalse.answerLegend') }}
        </legend>
        <label v-for="value in [true, false]" :key="String(value)" class="flex items-center gap-2">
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
    </section>

    <button
      type="button"
      :class="addBlockClass"
      @click="content.statements.push(createStatement())"
    >
      {{ t('trueFalse.add') }}
    </button>

    <label class="flex items-center gap-2">
      <input v-model="content.shuffle" type="checkbox" :class="checkboxClass" />
      <span>{{ t('trueFalse.shuffle') }}</span>
    </label>
  </div>
</template>

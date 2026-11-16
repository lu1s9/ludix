<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { fieldLabelClass, fieldNoteClass } from '@/components/editorStyles'
import LocalizedInput from '@/components/LocalizedInput.vue'
import { generateCrossword } from '@/core/generators/crossword'
import { LIMITS } from '@/core/limits'
import type { CrosswordContent, Locale } from '@/core/types'
import { createEntry } from './defaults'

const content = defineModel<CrosswordContent>({ required: true })
const props = defineProps<{ locale: Locale }>()

const { t } = useI18n()
const limits = LIMITS.crossword

const answers = computed(() =>
  content.value.entries.map((entry) => ({
    id: entry.id,
    answer: entry.answer[props.locale] ?? '',
  })),
)

function generate() {
  const { width, height, placements } = generateCrossword(answers.value)
  content.value.layouts[props.locale] = { width, height, placements }
}

// The layout is part of the saved activity. It is rebuilt only when the
// answers change, never just because the editor was opened.
watch(answers, generate, { deep: true })
onMounted(() => {
  if (!content.value.layouts[props.locale]) generate()
})
</script>

<template>
  <BlockList
    :title="t('crossword.items')"
    :items="content.entries"
    :item-label="(n) => t('crossword.entry', { n })"
    :remove-label="(n) => t('crossword.remove', { n })"
    :add-label="t('crossword.add')"
    :limit="{ max: limits.items.max, unit: t('limits.units.words') }"
    labelled
    @add="content.entries.push(createEntry())"
    @remove="content.entries.splice($event, 1)"
  >
    <template #default="{ item: entry, incomplete }">
      <div class="flex flex-wrap gap-3">
        <div class="flex-[1_1_9rem]">
          <label :for="`answer-${entry.id}`" :class="fieldLabelClass">
            {{ t('crossword.answer') }}
          </label>
          <!-- An incomplete block says why below; the field does not repeat it. -->
          <LocalizedInput
            :id="`answer-${entry.id}`"
            v-model="entry.answer"
            :locale="locale"
            :max="limits.text.answer"
            :missing="incomplete ? undefined : t('crossword.answerMissing')"
            class="mt-1"
            :placeholder="t('crossword.answerPlaceholder')"
          />
        </div>
        <div class="flex-[3_1_15rem]">
          <label :for="`clue-${entry.id}`" :class="fieldLabelClass">
            {{ t('crossword.clue') }}
          </label>
          <LocalizedInput
            :id="`clue-${entry.id}`"
            v-model="entry.clue"
            :locale="locale"
            :max="limits.text.clue"
            :missing="t('crossword.clueMissing')"
            class="mt-1"
            :placeholder="t('crossword.cluePlaceholder')"
          />
        </div>
      </div>
      <!-- Without an answer it is unfinished work; with one, it failed to cross the others. -->
      <p v-if="incomplete" :class="[fieldNoteClass, 'mt-2']" role="status">
        {{ t(entry.answer[locale]?.trim() ? 'crossword.skipped' : 'crossword.answerMissing') }}
      </p>
    </template>
  </BlockList>
</template>

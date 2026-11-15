<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BlockList from '@/components/BlockList.vue'
import { fieldLabelClass, warningClass } from '@/components/editorStyles'
import LocalizedInput from '@/components/LocalizedInput.vue'
import { generateCrossword } from '@/core/generators/crossword'
import type { CrosswordContent, Locale } from '@/core/types'
import { createEntry } from './defaults'

const content = defineModel<CrosswordContent>({ required: true })
const props = defineProps<{ locale: Locale }>()

const { t } = useI18n()
/** Ids of the entries left out of the last layout because they cross nothing. */
const skipped = ref<string[]>([])

const answers = computed(() =>
  content.value.entries.map((entry) => ({
    id: entry.id,
    answer: entry.answer[props.locale] ?? '',
  })),
)

function generate() {
  const { skipped: left, ...layout } = generateCrossword(answers.value)
  content.value.layouts[props.locale] = layout
  // An empty answer is unfinished work, not a word that failed to cross.
  skipped.value = left.filter((id) => answers.value.find((entry) => entry.id === id)?.answer.trim())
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
    labelled
    @add="content.entries.push(createEntry())"
    @remove="content.entries.splice($event, 1)"
  >
    <template #default="{ item: entry }">
      <div class="flex flex-wrap gap-3">
        <div class="flex-[1_1_9rem]">
          <label :for="`answer-${entry.id}`" :class="fieldLabelClass">
            {{ t('crossword.answer') }}
          </label>
          <LocalizedInput
            :id="`answer-${entry.id}`"
            v-model="entry.answer"
            :locale="locale"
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
            class="mt-1"
            :placeholder="t('crossword.cluePlaceholder')"
          />
        </div>
      </div>
      <p v-if="skipped.includes(entry.id)" :class="warningClass" role="status">
        {{ t('crossword.skipped') }}
      </p>
    </template>
  </BlockList>
</template>

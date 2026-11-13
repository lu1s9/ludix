<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { addBlockClass, cardClass, dangerButtonClass } from '@/components/editorStyles'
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
  <div class="space-y-6">
    <section
      v-for="(entry, index) in content.entries"
      :key="entry.id"
      :class="cardClass"
      :aria-label="t('crossword.entry', { n: index + 1 })"
    >
      <div class="flex items-center justify-between gap-3">
        <h3 class="font-semibold">{{ t('crossword.entry', { n: index + 1 }) }}</h3>
        <button type="button" :class="dangerButtonClass" @click="content.entries.splice(index, 1)">
          {{ t('crossword.remove') }}
        </button>
      </div>
      <div class="mt-3 grid gap-4 sm:grid-cols-[1fr_2fr]">
        <div>
          <label :for="`answer-${entry.id}`" class="text-sm font-medium text-slate-700">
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
        <div>
          <label :for="`clue-${entry.id}`" class="text-sm font-medium text-slate-700">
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
      <p v-if="skipped.includes(entry.id)" class="mt-2 text-sm text-amber-800" role="status">
        {{ t('crossword.skipped') }}
      </p>
    </section>

    <button type="button" :class="addBlockClass" @click="content.entries.push(createEntry())">
      {{ t('crossword.add') }}
    </button>
  </div>
</template>

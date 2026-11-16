<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BlockList, { blockDomId } from '@/components/BlockList.vue'
import {
  cardClass,
  fieldLabelClass,
  fieldNoteClass,
  linkButtonClass,
} from '@/components/editorStyles'
import SegmentedControl from '@/components/SegmentedControl.vue'
import TagInput from '@/components/TagInput.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import { generateWordSearch } from '@/core/generators/wordSearch'
import { normalizeWord } from '@/core/generators/words'
import { hasText, isWordPlayable } from '@/core/incomplete'
import {
  fitToLimit,
  largerWordSearchSize,
  LIMITS,
  wordSearchMax,
  wordSearchSizeFor,
} from '@/core/limits'
import type { Locale, WordSearchContent } from '@/core/types'
import { createWord, SIZES } from './defaults'

const content = defineModel<WordSearchContent>({ required: true })
const props = defineProps<{ locale: Locale }>()

const { t } = useI18n()

const words = computed(() => content.value.words.map((word) => word.text[props.locale] ?? ''))

function generate() {
  const { rows, placements } = generateWordSearch(words.value, content.value)
  content.value.grids[props.locale] = { rows, placements }
}

// The grid is part of the saved activity. It is rebuilt only when what goes
// into it changes, never just because the editor was opened.
watch(
  () => [words.value, content.value.size, content.value.diagonals, content.value.backwards],
  generate,
  { deep: true },
)
onMounted(() => {
  if (!content.value.grids[props.locale]) generate()
})

/** What to say about a word that will not play as written, if anything. */
function problem(text: string): string | undefined {
  const { size } = content.value
  const letters = normalizeWord(text).length
  const named = { word: text, n: letters, size }
  if (letters < LIMITS['word-search'].minWordLength) {
    return t('wordSearch.tooShort', { word: text, min: LIMITS['word-search'].minWordLength })
  }
  if (!isWordPlayable(text, content.value.grids[props.locale])) {
    const fit = SIZES.find((other) => other > size)
    return fit
      ? t('wordSearch.notPlaced', { ...named, fit })
      : t('wordSearch.notPlacedNoFit', named)
  }
  // The generator makes room for a word longer than the grid by growing it.
  if (letters > size) {
    const fit = wordSearchSizeFor(letters)
    return fit ? t('wordSearch.tooLong', { ...named, fit }) : t('wordSearch.tooLongNoFit', named)
  }
  return undefined
}

/** The words written in this language, one tag each. */
const tags = computed(() =>
  content.value.words
    .filter((word) => word.text[props.locale])
    .map((word) => {
      const text = word.text[props.locale] ?? ''
      const reason = problem(text)
      return { id: word.id, domId: blockDomId(word.id), text, reason, warning: Boolean(reason) }
    }),
)
const problems = computed(() => tags.value.filter((tag) => tag.reason))

const max = computed(() => wordSearchMax(content.value.size))
const isFull = computed(() => tags.value.length >= max.value)
const largerSize = computed(() => largerWordSearchSize(content.value.size))
/** Words typed or pasted that did not fit under the limit, until the next change. */
const leftOut = ref<string[]>([])

function addWords(texts: string[]) {
  const { added, skipped } = fitToLimit(tags.value.length, max.value, texts)
  for (const text of added) {
    // A word waiting for this language (empty, or written only in the other one) takes it.
    const waiting = content.value.words.find((word) => !word.text[props.locale])
    if (waiting) waiting.text = { ...waiting.text, [props.locale]: text }
    else content.value.words.push({ ...createWord(), text: { [props.locale]: text } })
  }
  leftOut.value = skipped
}

function removeWord(id: string) {
  leftOut.value = []
  const index = content.value.words.findIndex((word) => word.id === id)
  if (index < 0) return
  // The word stays if it is written in another language.
  const rest = { ...content.value.words[index].text }
  delete rest[props.locale]
  if (hasText(rest)) content.value.words[index].text = rest
  else content.value.words.splice(index, 1)
}
</script>

<template>
  <div>
    <BlockList
      :title="t('wordSearch.words')"
      :items="content.words"
      :limit="{
        count: tags.length,
        max,
        unit: t('limits.units.words'),
        fullLabel: t('limits.maxInSize', { size: content.size }),
      }"
    >
      <template v-if="isFull && largerSize" #limit-note>
        <i18n-t
          keypath="limits.sizeFix"
          tag="p"
          class="mt-1.5 text-[13px] text-ink-muted"
          scope="global"
        >
          <template #action>
            <button
              type="button"
              class="-my-3 min-h-11 cursor-pointer rounded-btn px-1 font-semibold text-ink underline underline-offset-4"
              @click="content.size = largerSize"
            >
              {{ t('limits.sizeFixAction', { size: largerSize }) }}
            </button>
          </template>
          <template #max>{{ wordSearchMax(largerSize) }}</template>
        </i18n-t>
      </template>
      <template #body>
        <label for="word-search-words" class="sr-only">{{ t('wordSearch.words') }}</label>
        <TagInput
          class="mt-3"
          input-id="word-search-words"
          :tags="tags"
          :placeholder="t('wordSearch.tagPlaceholder')"
          :remove-label="(word) => t('wordSearch.removeTag', { word })"
          :full="isFull"
          @add="addWords"
          @remove="removeWord"
        />
        <!-- Amber, never red: each word says why it will not play as written and what fixes it. -->
        <div role="status">
          <ul v-if="problems.length" class="mt-2 space-y-1">
            <li v-for="tag in problems" :key="tag.id" :class="fieldNoteClass">{{ tag.reason }}</li>
          </ul>
          <p v-if="leftOut.length" :class="[fieldNoteClass, 'mt-2']">
            {{ t('limits.leftOut', { names: leftOut.join(', ') }, leftOut.length) }}
          </p>
        </div>
        <p class="mt-2 text-[13px] text-ink-muted">{{ t('wordSearch.tagHint') }}</p>
      </template>
    </BlockList>

    <section :class="[cardClass, 'mt-6']">
      <span id="word-search-size" :class="fieldLabelClass">{{ t('wordSearch.size') }}</span>
      <SegmentedControl
        v-model="content.size"
        class="mt-1"
        aria-labelledby="word-search-size"
        :options="SIZES.map((size) => ({ value: size, label: `${size}×${size}` }))"
      />
      <ToggleSwitch v-model="content.diagonals" class="mt-3">
        {{ t('wordSearch.diagonals') }}
      </ToggleSwitch>
      <ToggleSwitch v-model="content.backwards">{{ t('wordSearch.backwards') }}</ToggleSwitch>
      <button type="button" :class="linkButtonClass" @click="generate">
        {{ t('wordSearch.regenerate') }}
      </button>
    </section>
  </div>
</template>

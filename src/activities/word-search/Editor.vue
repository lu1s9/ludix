<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  addBlockClass,
  cardClass,
  checkboxClass,
  dangerButtonClass,
  inputClass,
  linkButtonClass,
} from '@/components/editorStyles'
import LocalizedInput from '@/components/LocalizedInput.vue'
import { generateWordSearch } from '@/core/generators/wordSearch'
import type { Locale, WordSearchContent } from '@/core/types'
import { createWord, SIZES } from './defaults'

const content = defineModel<WordSearchContent>({ required: true })
const props = defineProps<{ locale: Locale }>()

const { t } = useI18n()
/** Words left out of the last generated grid because they did not fit. */
const skipped = ref<string[]>([])

const words = computed(() => content.value.words.map((word) => word.text[props.locale] ?? ''))

function generate() {
  const { skipped: left, ...grid } = generateWordSearch(words.value, content.value)
  content.value.grids[props.locale] = grid
  skipped.value = left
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
</script>

<template>
  <div class="space-y-6">
    <section :class="cardClass">
      <h3 class="font-semibold">{{ t('wordSearch.words') }}</h3>
      <ul class="mt-3 space-y-2">
        <li v-for="(word, index) in content.words" :key="word.id" class="flex items-center gap-2">
          <LocalizedInput
            v-model="word.text"
            :locale="locale"
            :placeholder="t('wordSearch.wordPlaceholder', { n: index + 1 })"
            :aria-label="t('wordSearch.wordPlaceholder', { n: index + 1 })"
          />
          <button
            type="button"
            :class="[dangerButtonClass, 'size-8 flex-none']"
            :aria-label="t('wordSearch.removeWord', { n: index + 1 })"
            @click="content.words.splice(index, 1)"
          >
            ✕
          </button>
        </li>
      </ul>
      <p v-if="skipped.length" class="mt-2 text-sm text-amber-800" role="status">
        {{ t('wordSearch.skipped', { words: skipped.join(', ') }) }}
      </p>
    </section>

    <button type="button" :class="addBlockClass" @click="content.words.push(createWord())">
      {{ t('wordSearch.addWord') }}
    </button>

    <section :class="[cardClass, 'space-y-3']">
      <div class="flex items-center gap-3">
        <label for="word-search-size" class="font-medium">{{ t('wordSearch.size') }}</label>
        <select id="word-search-size" v-model.number="content.size" :class="[inputClass, 'w-auto']">
          <option v-for="size in SIZES" :key="size" :value="size">{{ size }} × {{ size }}</option>
        </select>
      </div>
      <label class="flex items-center gap-2">
        <input v-model="content.diagonals" type="checkbox" :class="checkboxClass" />
        <span>{{ t('wordSearch.diagonals') }}</span>
      </label>
      <label class="flex items-center gap-2">
        <input v-model="content.backwards" type="checkbox" :class="checkboxClass" />
        <span>{{ t('wordSearch.backwards') }}</span>
      </label>
      <button type="button" :class="linkButtonClass" @click="generate">
        {{ t('wordSearch.regenerate') }}
      </button>
    </section>
  </div>
</template>

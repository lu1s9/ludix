<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { checkboxClass, inputClass } from '@/components/editorStyles'
import PrintSheet from '@/components/PrintSheet.vue'
import { preferredLocale } from '@/core/activity'
import { LANGUAGES, type Activity, type Locale } from '@/core/types'
import { findPlayable } from '@/session'

const props = defineProps<{ id: string }>()
const { t, locale: appLocale } = useI18n()

const activity = ref<Activity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
const locale = ref<Locale>('es')
const withAnswers = ref(false)

onMounted(async () => {
  activity.value = await findPlayable(props.id)
  if (activity.value) locale.value = preferredLocale(activity.value, appLocale.value)
  loadState.value = activity.value ? 'ready' : 'missing'
})

const print = () => window.print()
</script>

<template>
  <p v-if="loadState === 'loading'" class="text-slate-600">{{ t('common.loading') }}</p>
  <p v-else-if="!activity" class="text-slate-600">{{ t('common.notFound') }}</p>

  <div v-else>
    <!-- Controls stay on screen; only the sheets below go to paper. -->
    <div
      class="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 print:hidden"
    >
      <button
        type="button"
        class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        @click="print"
      >
        {{ t('print.print') }}
      </button>
      <label v-if="activity.type !== 'memory'" class="flex items-center gap-2">
        <input v-model="withAnswers" type="checkbox" :class="checkboxClass" />
        {{ t('print.withAnswers') }}
      </label>
      <label v-if="activity.locales.length > 1" class="flex items-center gap-2">
        {{ t('print.language') }}
        <select v-model="locale" :class="[inputClass, 'w-auto']">
          <option v-for="item in activity.locales" :key="item" :value="item">
            {{ LANGUAGES[item] }}
          </option>
        </select>
      </label>
      <RouterLink
        :to="{ name: 'play', params: { id: activity.id } }"
        class="ml-auto text-sm font-medium text-indigo-700 hover:underline"
      >
        {{ t('common.play') }}
      </RouterLink>
    </div>

    <div class="rounded-xl border border-slate-200 bg-white p-8 print:border-0 print:p-0">
      <PrintSheet :activity="activity" :locale="locale" />
      <PrintSheet
        v-if="withAnswers && activity.type !== 'memory'"
        :activity="activity"
        :locale="locale"
        answers
        class="mt-10 break-before-page border-t border-dashed border-slate-300 pt-10 print:mt-0 print:border-0 print:pt-0"
      />
    </div>
  </div>
</template>

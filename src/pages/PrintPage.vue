<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  ghostButtonClass,
  iconAttrs,
  inputClass,
  linkButtonClass,
  primaryButtonClass,
} from '@/components/editorStyles'
import LoadError from '@/components/LoadError.vue'
import PrintSheet from '@/components/PrintSheet.vue'
import { useRequest } from '@/composables/useRequest'
import { preferredLocale } from '@/core/activity'
import { LANGUAGES, type Activity, type Locale } from '@/core/types'
import { loadPlayable } from '@/session'

const props = defineProps<{ id: string }>()
const { t, locale: appLocale } = useI18n()

const activity = ref<Activity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
const locale = ref<Locale>('es')
const withAnswers = ref(false)

const loader = useRequest(() => loadPlayable(props.id))

async function open(request: Promise<boolean>) {
  // A failed load is not "missing": trying again may work.
  if (!(await request)) return
  activity.value = loader.data.value
  if (activity.value) locale.value = preferredLocale(activity.value, appLocale.value)
  loadState.value = activity.value ? 'ready' : 'missing'
}

onMounted(() => open(loader.run()))

/** Memory has no answer sheet: its cards already show everything. */
const answersShown = computed(() => withAnswers.value && activity.value?.type !== 'memory')

const print = () => window.print()

// On screen each sheet looks like a letter page; on paper the browser sets the margins.
const sheetClass =
  'mx-auto min-h-[1056px] w-full max-w-[816px] bg-white px-6 py-8 shadow-[0_2px_4px_rgb(0_0_0/0.06),0_20px_50px_-24px_rgb(0_0_0/0.3)] sm:px-18 sm:pt-16 sm:pb-12 print:min-h-0 print:max-w-none print:p-0 print:shadow-none'
</script>

<template>
  <LoadError
    v-if="loader.state.value === 'error' || (loadState === 'loading' && loader.attempts.value > 1)"
    class="max-w-xl"
    :title="t('play.loadError')"
    :attempts="loader.attempts.value"
    :busy="loader.state.value === 'loading'"
    @retry="open(loader.retry())"
  >
    <RouterLink :to="{ name: 'library' }" :class="linkButtonClass">
      {{ t('common.backToActivities') }}
    </RouterLink>
  </LoadError>
  <p v-else-if="loadState === 'loading'" class="text-ink-muted">{{ t('common.loading') }}</p>
  <p v-else-if="!activity" class="text-ink-muted">{{ t('common.notFound') }}</p>

  <div v-else>
    <!-- Controls stay on screen; only the sheets below go to paper. -->
    <div
      class="relative z-10 -mx-4 -mt-10 mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-paper px-4 py-3 sm:sticky sm:top-0 sm:-mx-6 sm:px-6 print:hidden"
    >
      <RouterLink
        :to="{ name: 'edit', params: { id: activity.id } }"
        :class="[ghostButtonClass, '-ml-2 px-2']"
      >
        <svg v-bind="iconAttrs" class="size-4.5"><path d="M15 6l-6 6 6 6" /></svg>
        {{ t('print.backToEditor') }}
      </RouterLink>
      <span class="hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true" />
      <button
        v-if="activity.type !== 'memory'"
        type="button"
        role="switch"
        :aria-checked="withAnswers"
        class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-btn px-1 text-[15px] font-medium"
        @click="withAnswers = !withAnswers"
      >
        <!-- The knob moves as well as the track changing colour. -->
        <span
          class="flex h-6.5 w-11 flex-none rounded-full border border-ink p-0.5"
          :class="withAnswers ? 'justify-end bg-ink' : 'justify-start bg-white'"
          aria-hidden="true"
        >
          <span class="size-5 rounded-full" :class="withAnswers ? 'bg-white' : 'bg-ink'" />
        </span>
        {{ t('print.withAnswers') }}
      </button>
      <label
        v-if="activity.locales.length > 1"
        class="flex min-h-11 items-center gap-2 text-[15px] font-medium"
      >
        {{ t('print.language') }}
        <select v-model="locale" :class="[inputClass, 'w-auto']">
          <option v-for="item in activity.locales" :key="item" :value="item">
            {{ LANGUAGES[item] }}
          </option>
        </select>
      </label>
      <span class="flex items-center gap-1.5 text-sm text-ink-muted">
        <svg v-bind="iconAttrs" class="size-4 flex-none">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3v18" />
        </svg>
        {{ t('print.blackAndWhite') }}
        <span aria-hidden="true">·</span>
        <span role="status">{{ t('print.pages', answersShown ? 2 : 1) }}</span>
      </span>
      <div class="ml-auto flex flex-wrap items-center gap-2">
        <RouterLink :to="{ name: 'play', params: { id: activity.id } }" :class="ghostButtonClass">
          {{ t('common.play') }}
        </RouterLink>
        <button type="button" :class="primaryButtonClass" @click="print">
          <svg v-bind="iconAttrs" class="size-4.5">
            <path
              d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"
            />
            <path d="M7 14h10v6H7z" />
          </svg>
          {{ t('print.print') }}
        </button>
      </div>
    </div>

    <div class="flex flex-col gap-8 print:block">
      <PrintSheet :activity="activity" :locale="locale" :page="1" :class="sheetClass" />
      <PrintSheet
        v-if="answersShown"
        :activity="activity"
        :locale="locale"
        :page="2"
        answers
        :class="[sheetClass, 'break-before-page']"
      />
    </div>
  </div>
</template>

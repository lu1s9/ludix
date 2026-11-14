<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { registry } from '@/activities/registry'
import CsvImport from '@/components/CsvImport.vue'
import { checkboxClass } from '@/components/editorStyles'
import ExportPanel from '@/components/ExportPanel.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import SharePanel from '@/components/SharePanel.vue'
import type { ActivityStorage } from '@/core/storage'
import { LOCALES, THEME_IDS, type Activity, type Locale } from '@/core/types'
import PlayerShell from '@/player/PlayerShell.vue'
import { activeStorage } from '@/session'

const AUTOSAVE_DELAY_MS = 600

const props = defineProps<{ id: string }>()
const { t } = useI18n()

const activity = ref<Activity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
const saveState = ref<'saved' | 'saving' | 'error'>('saved')
/** Which panel shows on small screens; large screens show both. */
const panel = ref<'edit' | 'preview'>('edit')

const definition = computed(() => activity.value && registry[activity.value.type])
/** The language being written. A bilingual activity is edited one language at a time. */
const editing = ref<Locale>('es')
const locale = computed<Locale>(() =>
  activity.value?.locales.includes(editing.value)
    ? editing.value
    : (activity.value?.locales[0] ?? 'es'),
)

function toggleLanguage(language: Locale, event: Event) {
  if (!activity.value) return
  const wanted = (event.target as HTMLInputElement).checked
  const next = LOCALES.filter((item) =>
    item === language ? wanted : activity.value?.locales.includes(item),
  )
  // An activity always has at least one language.
  if (next.length === 0) {
    ;(event.target as HTMLInputElement).checked = true
    return
  }
  activity.value.locales = next
  if (wanted) editing.value = language
}

// Where this activity was loaded from. Edits go back there even if the
// person signs out meanwhile, so account data never lands on the device.
let store: ActivityStorage | undefined
let tracking = false
let timer: ReturnType<typeof setTimeout> | undefined

async function save() {
  clearTimeout(timer)
  timer = undefined
  if (!activity.value) return
  // A plain copy: the database cannot store Vue's reactive proxies.
  const snapshot: Activity = JSON.parse(JSON.stringify(activity.value))
  snapshot.updatedAt = new Date().toISOString()
  try {
    if (!store) throw new Error('Nothing loaded')
    await store.save(snapshot)
    // A newer edit may already be waiting; then the state stays "saving".
    if (!timer) saveState.value = 'saved'
  } catch {
    saveState.value = 'error'
  }
}

function saveIfPending() {
  if (timer) void save()
}

watch(
  activity,
  () => {
    if (!tracking) return
    saveState.value = 'saving'
    clearTimeout(timer)
    timer = setTimeout(save, AUTOSAVE_DELAY_MS)
  },
  { deep: true },
)

function onVisibilityChange() {
  if (document.visibilityState === 'hidden') saveIfPending()
}

onMounted(async () => {
  document.addEventListener('visibilitychange', onVisibilityChange)
  store = await activeStorage()
  const found = await store.get(props.id).catch(() => undefined)
  if (!found || !registry[found.type]) {
    loadState.value = 'missing'
    return
  }
  activity.value = found
  editing.value = found.locales[0]
  loadState.value = 'ready'
  // Start tracking after the load itself has been processed, so opening
  // an activity does not count as an edit.
  await nextTick()
  tracking = true
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
  saveIfPending()
})

const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600'
const tabClass =
  'flex-1 rounded-md px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
</script>

<template>
  <p v-if="loadState === 'loading'" class="text-slate-600">{{ t('common.loading') }}</p>

  <div v-else-if="loadState === 'missing' || !activity || !definition">
    <p class="text-slate-600">{{ t('common.notFound') }}</p>
    <RouterLink :to="{ name: 'library' }" class="mt-2 inline-block text-indigo-700 hover:underline">
      {{ t('common.backToActivities') }}
    </RouterLink>
  </div>

  <div v-else>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <RouterLink :to="{ name: 'library' }" class="text-sm text-indigo-700 hover:underline">
        ← {{ t('common.backToActivities') }}
      </RouterLink>
      <div class="flex items-center gap-4">
        <span
          class="text-sm"
          :class="saveState === 'error' ? 'font-medium text-red-700' : 'text-slate-500'"
          role="status"
        >
          {{ t(`editor.${saveState}`) }}
        </span>
        <RouterLink
          :to="{ name: 'print', params: { id: activity.id } }"
          class="text-sm font-medium text-indigo-700 hover:underline"
        >
          {{ t('print.print') }}
        </RouterLink>
        <RouterLink
          :to="{ name: 'play', params: { id: activity.id } }"
          class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          {{ t('common.play') }}
        </RouterLink>
      </div>
    </div>

    <ExportPanel :activity="activity" class="mt-4" />
    <SharePanel :activity="activity" class="mt-3" />

    <div class="mt-4 flex gap-1 rounded-lg bg-slate-200 p-1 lg:hidden">
      <button
        v-for="option in ['edit', 'preview'] as const"
        :key="option"
        type="button"
        :class="[tabClass, panel === option ? 'bg-white shadow-sm' : 'text-slate-600']"
        :aria-pressed="panel === option"
        @click="panel = option"
      >
        {{ t(`editor.${option}`) }}
      </button>
    </div>

    <div class="mt-4 grid gap-6 lg:grid-cols-2">
      <section :class="{ 'hidden lg:block': panel !== 'edit' }">
        <div class="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <fieldset class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <legend class="float-left mr-4 font-semibold">{{ t('editor.languages') }}</legend>
            <label v-for="language in LOCALES" :key="language" class="flex items-center gap-2">
              <input
                type="checkbox"
                :class="checkboxClass"
                :checked="activity.locales.includes(language)"
                @change="toggleLanguage(language, $event)"
              />
              {{ t(`languages.${language}`) }}
            </label>
          </fieldset>
          <div
            v-if="activity.locales.length > 1"
            class="flex gap-1 rounded-lg bg-slate-200 p-1"
            role="group"
            :aria-label="t('editor.writingIn')"
          >
            <button
              v-for="language in activity.locales"
              :key="language"
              type="button"
              :class="[tabClass, locale === language ? 'bg-white shadow-sm' : 'text-slate-600']"
              :aria-pressed="locale === language"
              @click="editing = language"
            >
              {{ t('editor.writingLanguage', { language: t(`languages.${language}`) }) }}
            </button>
          </div>
          <div>
            <label for="activity-title" class="font-semibold">{{ t('editor.title') }}</label>
            <LocalizedInput
              id="activity-title"
              v-model="activity.title"
              :locale="locale"
              class="mt-1"
              :placeholder="t('editor.titlePlaceholder')"
            />
          </div>
          <div>
            <label for="activity-instructions" class="font-semibold">
              {{ t('editor.instructions') }}
            </label>
            <LocalizedInput
              id="activity-instructions"
              :model-value="activity.instructions ?? {}"
              :locale="locale"
              multiline
              class="mt-1"
              :placeholder="t('editor.instructionsPlaceholder')"
              @update:model-value="activity.instructions = $event"
            />
          </div>
          <div class="flex items-center gap-3">
            <label for="activity-theme" class="font-semibold">{{ t('editor.theme') }}</label>
            <select id="activity-theme" v-model="activity.theme" :class="[inputClass, 'w-auto']">
              <option v-for="theme in THEME_IDS" :key="theme" :value="theme">
                {{ t(`themes.${theme}`) }}
              </option>
            </select>
          </div>
        </div>
        <component
          :is="definition.Editor"
          :key="locale"
          v-model="activity.content"
          :locale="locale"
          class="mt-6"
        />
        <CsvImport :activity="activity" :locale="locale" class="mt-6" />
      </section>

      <section :class="{ 'hidden lg:block': panel !== 'preview' }">
        <div class="lg:sticky lg:top-4">
          <h2 class="hidden text-sm font-medium text-slate-500 lg:block">
            {{ t('editor.preview') }}
          </h2>
          <div class="overflow-hidden rounded-xl border border-slate-200 lg:mt-2">
            <PlayerShell :activity="activity" :locale="locale" :player="definition.Player" />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

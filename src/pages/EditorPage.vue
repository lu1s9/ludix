<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { registry } from '@/activities/registry'
import { importTargetKey } from '@/components/BlockList.vue'
import {
  cardClass,
  fieldLabelClass,
  iconAttrs,
  linkButtonClass,
  segmentClass,
  segmentTrayClass,
} from '@/components/editorStyles'
import EditorTopBar from '@/components/EditorTopBar.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import ThemeSwatches from '@/components/ThemeSwatches.vue'
import { resolveText } from '@/core/activity'
import type { ActivityStorage } from '@/core/storage'
import { LANGUAGES, LOCALES, type Activity, type Locale } from '@/core/types'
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

/** Adds or takes out one of the languages of the activity. */
function toggleLanguage(language: Locale) {
  if (!activity.value) return
  const wanted = !activity.value.locales.includes(language)
  const next = LOCALES.filter((item) =>
    item === language ? wanted : activity.value?.locales.includes(item),
  )
  // An activity always has at least one language.
  if (next.length === 0) return
  activity.value.locales = next
  if (wanted) editing.value = language
}

provide(importTargetKey, { activity, locale })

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
</script>

<template>
  <p v-if="loadState === 'loading'" class="pt-10 text-ink-muted">{{ t('common.loading') }}</p>

  <div v-else-if="loadState === 'missing' || !activity || !definition" class="pt-10">
    <p class="text-ink-muted">{{ t('common.notFound') }}</p>
    <RouterLink :to="{ name: 'library' }" :class="[linkButtonClass, 'mt-2']">
      {{ t('common.backToActivities') }}
    </RouterLink>
  </div>

  <div v-else>
    <EditorTopBar
      :activity="activity"
      :title="resolveText(activity.title, locale)"
      :save-state="saveState"
    />

    <div :class="[segmentTrayClass, 'mt-4 lg:hidden']">
      <button
        v-for="option in ['edit', 'preview'] as const"
        :key="option"
        type="button"
        :class="segmentClass"
        :aria-pressed="panel === option"
        @click="panel = option"
      >
        {{ t(`editor.${option}`) }}
      </button>
    </div>

    <div class="mt-4 grid items-start gap-6 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_27.5rem]">
      <div :class="{ 'hidden lg:block': panel !== 'edit' }">
        <section :class="[cardClass, 'space-y-4']" :aria-label="t('editor.general')">
          <div>
            <label for="activity-title" :class="fieldLabelClass">{{ t('editor.title') }}</label>
            <LocalizedInput
              id="activity-title"
              v-model="activity.title"
              :locale="locale"
              display
              class="-ml-2.5"
              :placeholder="t('editor.titlePlaceholder')"
            />
          </div>
          <div>
            <label for="activity-instructions" :class="fieldLabelClass">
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
          <div class="flex flex-wrap gap-x-8 gap-y-4">
            <fieldset>
              <legend :class="fieldLabelClass">{{ t('editor.languages') }}</legend>
              <div class="mt-1 flex flex-wrap gap-2">
                <!-- The mark changes with the state: a check when the language is in, a plus when not. -->
                <button
                  v-for="language in LOCALES"
                  :key="language"
                  type="button"
                  class="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold"
                  :class="
                    activity.locales.includes(language)
                      ? 'border-ink bg-ink text-white'
                      : 'border-line-strong bg-white text-ink hover:bg-sand'
                  "
                  :aria-pressed="activity.locales.includes(language)"
                  @click="toggleLanguage(language)"
                >
                  <svg v-bind="iconAttrs" stroke-width="3" class="size-3.5">
                    <path v-if="activity.locales.includes(language)" d="M5 12.5l4.5 4.5L19 7.5" />
                    <path v-else d="M12 5v14M5 12h14" />
                  </svg>
                  {{ LANGUAGES[language] }}
                </button>
              </div>
            </fieldset>
            <ThemeSwatches v-model="activity.theme" />
          </div>
          <div v-if="activity.locales.length > 1">
            <span id="writing-in" :class="fieldLabelClass">{{ t('editor.writingIn') }}</span>
            <div :class="[segmentTrayClass, 'mt-1']" role="group" aria-labelledby="writing-in">
              <button
                v-for="language in activity.locales"
                :key="language"
                type="button"
                :class="segmentClass"
                :aria-pressed="locale === language"
                @click="editing = language"
              >
                {{ LANGUAGES[language] }}
              </button>
            </div>
          </div>
        </section>
        <component
          :is="definition.Editor"
          :key="locale"
          v-model="activity.content"
          :locale="locale"
          class="mt-6"
        />
      </div>

      <aside :class="{ 'hidden lg:block': panel !== 'preview' }" :aria-label="t('editor.preview')">
        <div class="lg:sticky lg:top-24">
          <p class="hidden text-[13px] font-semibold text-ink-muted lg:block">
            {{ t('editor.preview') }} · {{ t('editor.previewHint') }}
          </p>
          <div
            class="overflow-hidden rounded-card border border-line lg:mt-2.5 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto"
          >
            <PlayerShell :activity="activity" :locale="locale" :player="definition.Player" />
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

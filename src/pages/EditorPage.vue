<script setup lang="ts">
import { computed, nextTick, onMounted, provide, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { registry } from '@/activities/registry'
import { goToBlock, importTargetKey, incompleteKey } from '@/components/BlockList.vue'
import {
  cardClass,
  fieldLabelClass,
  iconAttrs,
  linkButtonClass,
  primaryButtonClass,
  segmentClass,
  segmentTrayClass,
  warningClass,
} from '@/components/editorStyles'
import EditorTopBar from '@/components/EditorTopBar.vue'
import LimitIndicator from '@/components/LimitIndicator.vue'
import LoadError from '@/components/LoadError.vue'
import LocalizedInput from '@/components/LocalizedInput.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import ThemeSwatches from '@/components/ThemeSwatches.vue'
import { useAutosave } from '@/composables/useAutosave'
import { useRequest } from '@/composables/useRequest'
import { resolveText } from '@/core/activity'
import { incompleteIds, playableShortfall } from '@/core/incomplete'
import { imageWeight, MAX_IMAGES_BYTES } from '@/core/limits'
import { keepPending, loadWithPending, uploadKept } from '@/core/pendingSync'
import type { ActivityStorage } from '@/core/storage'
import { LANGUAGES, LOCALES, type Activity, type Locale } from '@/core/types'
import PlayerShell from '@/player/PlayerShell.vue'
import { editingStorage } from '@/session'

const props = defineProps<{ id: string }>()
const { t } = useI18n()

const activity = ref<Activity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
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

/** Items that were started but will not show when playing, by the players' own rules. */
const incomplete = computed(() =>
  activity.value ? incompleteIds(activity.value, locale.value) : [],
)
provide(incompleteKey, incomplete)
/** Fewer playable items than the type needs. Advice only: nothing is blocked. */
const shortfall = computed(() =>
  activity.value ? playableShortfall(activity.value, locale.value) : undefined,
)

async function goToIncomplete() {
  // On a small screen the list may be behind the preview.
  panel.value = 'edit'
  await nextTick()
  goToBlock(incomplete.value[0])
}

/** The images that travel inside the activity, and what they weigh. */
const images = computed(() => imageWeight(activity.value?.content))
/** "1.4", "4": one decimal, and none when it would be zero. */
const megabytes = (bytes: number) => String(Number((bytes / (1024 * 1024)).toFixed(1)))

// Where this activity was loaded from. Edits go back there even if the
// person signs out meanwhile, so account data never lands on the device.
let store: ActivityStorage | undefined
// With an account: the browser copy of the changes that are not uploaded yet.
let pending: ActivityStorage | undefined
let tracking = false
/**
 * The account no longer has this activity: it was deleted from another device
 * while it was open here. Saving stops, and what is on screen can be recovered.
 */
const deletedElsewhere = ref(false)

const autosave = useAutosave<Activity>({
  snapshot() {
    if (!activity.value || !store) return undefined
    // A plain copy: the database cannot store Vue's reactive proxies.
    const snapshot: Activity = JSON.parse(JSON.stringify(activity.value))
    snapshot.updatedAt = new Date().toISOString()
    return snapshot
  },
  async keep(snapshot) {
    if (pending) await keepPending(pending, snapshot)
  },
  async save(snapshot) {
    if (!store) throw new Error('Nothing loaded')
    if (!pending) await store.save(snapshot)
    // Nothing more goes up until the person decides to recover it.
    else if (deletedElsewhere.value) return
    else if (!(await uploadKept(pending, store, snapshot))) deletedElsewhere.value = true
  },
  // Only the account needs the network; the device's storage is always there.
  isOnline: () => !pending || navigator.onLine,
})
const { status: saveStatus, retryIn } = autosave
const keptInBrowser = ref(false)

watch(
  activity,
  () => {
    if (tracking) autosave.changed()
  },
  { deep: true },
)

const loader = useRequest(async () => {
  const target = await editingStorage()
  // With an account, what a closed tab left in the browser is settled against
  // the account first.
  const found = target.pending
    ? await loadWithPending(target.pending, target.storage, props.id)
    : { activity: await target.storage.get(props.id), unsynced: false }
  return { ...target, ...found }
})

async function open(request: Promise<boolean>) {
  if (!(await request) || !loader.data.value) return
  const loaded = loader.data.value
  if (!loaded.activity || !registry[loaded.activity.type]) {
    loadState.value = 'missing'
    return
  }
  store = loaded.storage
  pending = loaded.pending
  keptInBrowser.value = pending !== undefined
  activity.value = loaded.activity
  editing.value = loaded.activity.locales[0]
  loadState.value = 'ready'
  // Start tracking after the load itself has been processed, so opening
  // an activity does not count as an edit.
  await nextTick()
  tracking = true
  // A browser copy the account would not take: it is the latest there is, so
  // saving starts again right away and its status tells what happens.
  if (loaded.unsynced) autosave.changed()
}

/** Puts the activity back in the account as it is on screen, and goes on editing. */
const recovery = useRequest(async () => {
  if (!activity.value || !store) throw new Error('Nothing loaded')
  const snapshot: Activity = JSON.parse(JSON.stringify(activity.value))
  snapshot.updatedAt = new Date().toISOString()
  await store.save(snapshot)
})

async function recover() {
  if (await recovery.run()) deletedElsewhere.value = false
}

onMounted(() => open(loader.run()))
</script>

<template>
  <!-- Trying again may work (no connection, server down): unlike "not found" below. -->
  <LoadError
    v-if="loader.state.value === 'error' || (loadState === 'loading' && loader.attempts.value > 1)"
    class="mt-10 max-w-xl"
    :title="t('editor.loadError')"
    :safe="t('editor.loadSafe')"
    :attempts="loader.attempts.value"
    :busy="loader.state.value === 'loading'"
    @retry="open(loader.retry())"
  >
    <RouterLink :to="{ name: 'library' }" :class="linkButtonClass">
      {{ t('common.backToActivities') }}
    </RouterLink>
  </LoadError>

  <!-- The shape of the editor, shown only when the wait is long enough to notice. -->
  <div v-else-if="loadState === 'loading'" class="pt-4" aria-busy="true">
    <span class="sr-only" role="status">{{ loader.slow.value ? t('common.loading') : '' }}</span>
    <div
      v-if="loader.slow.value"
      class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_27.5rem]"
    >
      <div class="space-y-6">
        <div class="flex items-center gap-3">
          <SkeletonBlock class="size-[34px] rounded-btn" />
          <SkeletonBlock class="h-6 w-56 max-w-full" />
        </div>
        <div :class="[cardClass, 'space-y-4']">
          <SkeletonBlock class="h-11 w-2/3" />
          <SkeletonBlock class="h-20" />
          <SkeletonBlock class="h-11 w-1/2" />
        </div>
        <div :class="[cardClass, 'space-y-4']">
          <SkeletonBlock class="h-11" />
          <SkeletonBlock class="h-11" />
        </div>
      </div>
      <SkeletonBlock class="hidden h-96 rounded-card lg:block" />
    </div>
  </div>

  <div v-else-if="loadState === 'missing' || !activity || !definition" class="pt-10">
    <p class="text-ink-muted">{{ t('common.notFound') }}</p>
    <RouterLink :to="{ name: 'library' }" :class="[linkButtonClass, 'mt-2']">
      {{ t('common.backToActivities') }}
    </RouterLink>
  </div>

  <!-- Deleted from another device while open here. The deletion stands unless
       the person asks for the activity back. -->
  <div v-else-if="deletedElsewhere" class="max-w-xl pt-10" role="alert">
    <h1 class="font-display text-2xl font-bold">{{ t('editor.deleted.title') }}</h1>
    <p class="mt-2 text-ink-muted">{{ t('editor.deleted.body') }}</p>
    <p v-if="recovery.state.value === 'error'" class="mt-3 font-semibold text-danger">
      {{ t('editor.deleted.failed') }}
    </p>
    <div class="mt-5 flex flex-wrap items-center gap-3">
      <button
        type="button"
        :class="primaryButtonClass"
        :disabled="recovery.state.value === 'loading'"
        @click="recover"
      >
        {{ t('editor.deleted.recover') }}
      </button>
      <RouterLink :to="{ name: 'library' }" :class="linkButtonClass">
        {{ t('common.backToActivities') }}
      </RouterLink>
    </div>
  </div>

  <div v-else>
    <EditorTopBar
      :activity="activity"
      :title="resolveText(activity.title, locale)"
      :save-status="saveStatus"
      :retry-in="retryIn"
      :kept-in-browser="keptInBrowser"
      :incomplete="incomplete.length"
      @retry="autosave.retry()"
      @go-to-incomplete="goToIncomplete"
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
        <p v-if="shortfall" :class="[warningClass, 'mt-6']" role="status">
          {{
            t('limits.belowMin', {
              min: shortfall.min,
              count: shortfall.count,
              items: t(`limits.units.${shortfall.unit}`),
            })
          }}
        </p>
        <component
          :is="definition.Editor"
          :key="locale"
          v-model="activity.content"
          :locale="locale"
          class="mt-6"
        />
        <!-- Only when there are images: the weight is what makes an activity slow to open. -->
        <LimitIndicator
          v-if="images.count > 0"
          :class="[cardClass, 'mt-6']"
          :count="images.bytes"
          :max="MAX_IMAGES_BYTES"
          :label="
            t('limits.images', { used: megabytes(images.bytes), max: megabytes(MAX_IMAGES_BYTES) })
          "
          :status="t('limits.imageCount', images.count)"
        >
          <p v-if="images.bytes >= MAX_IMAGES_BYTES" class="mt-1.5 text-[13px] text-ink-muted">
            {{ t('limits.imagesFull') }}
          </p>
        </LimitIndicator>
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

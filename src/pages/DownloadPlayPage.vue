<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { registry } from '@/activities/registry'
import { primaryButtonClass, secondaryButtonClass } from '@/components/editorStyles'
import { useDownloads } from '@/composables/useDownloads'
import { toasts } from '@/composables/useToasts'
import { preferredLocale, resolveText } from '@/core/activity'
import { cloneCuratedActivity } from '@/core/catalog'
import { downloadsStorage, formatBytes, type DownloadedActivity } from '@/core/downloads'
import type { Locale } from '@/core/types'
import PlayerShell from '@/player/PlayerShell.vue'
import { activeStorage } from '@/session'

const props = defineProps<{ slug: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const { removeDownload } = useDownloads()

const currentLocale = computed<Locale>(() => (locale.value === 'en' ? 'en' : 'es'))
const record = ref<DownloadedActivity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
const cloning = ref(false)

async function load(slug: string) {
  loadState.value = 'loading'
  record.value = await downloadsStorage.get(slug).catch(() => undefined)
  loadState.value = record.value ? 'ready' : 'missing'
}

watch(() => props.slug, load, { immediate: true })

const title = computed(() =>
  record.value ? resolveText(record.value.activity.title, currentLocale.value) : '',
)
const summary = computed(() =>
  record.value ? resolveText(record.value.summary, currentLocale.value) : '',
)
const entry = computed(() => (record.value ? registry[record.value.activity.type] : undefined))
const playerLocale = computed(() =>
  record.value ? preferredLocale(record.value.activity, locale.value) : 'es',
)

async function useAsTemplate() {
  if (!record.value || cloning.value) return
  cloning.value = true
  try {
    const copy = cloneCuratedActivity(record.value.activity)
    await (await activeStorage()).save(copy)
    await router.push({ name: 'edit', params: { id: copy.id } })
  } catch {
    toasts.error(t('explore.cloneError'), () => void useAsTemplate())
  } finally {
    cloning.value = false
  }
}

async function removeCurrent() {
  if (!record.value) return
  const removedTitle = title.value
  try {
    await removeDownload(record.value.slug)
    toasts.success(t('downloads.removed', { title: removedTitle }))
    await router.push({ name: 'downloads' })
  } catch {
    toasts.error(t('downloads.removeError'))
  }
}
</script>

<template>
  <div v-if="loadState === 'missing'" class="space-y-4">
    <p class="text-ink-muted">{{ t('downloads.notFound') }}</p>
    <RouterLink :to="{ name: 'downloads' }" :class="secondaryButtonClass">
      ← {{ t('downloads.backToDownloads') }}
    </RouterLink>
  </div>

  <article v-else-if="record && entry" class="space-y-8">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <RouterLink
        :to="{ name: 'downloads' }"
        class="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <span aria-hidden="true">←</span>
        {{ t('downloads.backToDownloads') }}
      </RouterLink>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          :class="primaryButtonClass"
          :disabled="cloning"
          :aria-busy="cloning"
          @click="useAsTemplate"
        >
          {{ cloning ? t('explore.cloning') : t('explore.useTemplate') }}
        </button>
        <button
          type="button"
          class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-btn border border-line-strong bg-white px-4 text-sm font-semibold text-danger hover:border-danger hover:bg-danger-soft"
          @click="removeCurrent"
        >
          {{ t('common.delete') }}
        </button>
      </div>
    </div>

    <header class="space-y-2">
      <div class="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span class="rounded-md bg-brand-soft px-2 py-0.5 text-brand-ink">
          {{ t('downloads.readyOffline') }} · {{ formatBytes(record.bytes, currentLocale) }}
        </span>
        <span class="rounded-md bg-sand px-2 py-0.5 text-ink">
          {{ t(`activityTypes.${record.activity.type}.label`) }}
        </span>
        <span class="rounded-md border border-line px-2 py-0.5 text-ink-muted">
          {{ t(`explore.subjects.${record.subject}`) }}
        </span>
      </div>
      <h1 class="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        {{ title }}
      </h1>
      <p v-if="summary" class="max-w-2xl text-base text-ink-muted">{{ summary }}</p>
    </header>

    <div
      class="mx-auto max-w-[40rem] overflow-hidden rounded-card border border-line bg-white shadow-[0_1px_3px_rgba(17,24,39,0.06)]"
    >
      <PlayerShell
        :key="record.activity.id"
        :activity="record.activity"
        :locale="playerLocale"
        :player="entry.Player"
      />
    </div>
  </article>
</template>

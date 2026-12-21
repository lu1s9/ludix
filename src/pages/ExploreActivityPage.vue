<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { registry } from '@/activities/registry'
import { primaryButtonClass, secondaryButtonClass } from '@/components/editorStyles'
import LoadError from '@/components/LoadError.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import TypeIcon from '@/components/TypeIcon.vue'
import { useDownloads } from '@/composables/useDownloads'
import { useRequest } from '@/composables/useRequest'
import { toasts } from '@/composables/useToasts'
import { preferredLocale, resolveText } from '@/core/activity'
import {
  CURATED_CATALOG,
  cloneCuratedActivity,
  findCuratedBySlug,
  loadCuratedActivity,
} from '@/core/catalog'
import { downloadsStorage } from '@/core/downloads'
import { buildActivityHtml, exportFileName, fetchPlayerAssets } from '@/core/export'
import { canNativeShare, nativeShare, publicOrigin } from '@/core/platform'
import { applyPageSeo } from '@/core/seo'
import type { Activity, Locale } from '@/core/types'
import PlayerShell from '@/player/PlayerShell.vue'
import { activeStorage } from '@/session'

const props = defineProps<{ slug: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const { isDownloaded, isSaving, saveForOffline, removeDownload } = useDownloads()

const currentLocale = computed<Locale>(() => (locale.value === 'en' ? 'en' : 'es'))
const meta = computed(() => findCuratedBySlug(props.slug))
const activity = ref<Activity>()
const cloning = ref(false)
const downloading = ref(false)
const showNativeShare = canNativeShare()

const request = useRequest(async () => {
  try {
    const loaded = await loadCuratedActivity(props.slug)
    if (loaded) {
      activity.value = loaded
      return
    }
  } catch {
    // Fall back to locally downloaded copy when offline.
  }
  const offline = await downloadsStorage.get(props.slug).catch(() => undefined)
  if (offline) {
    activity.value = offline.activity
    return
  }
  throw new Error('Could not load activity')
})

watch(
  () => props.slug,
  () => {
    if (!findCuratedBySlug(props.slug)) {
      void router.replace({ name: 'explore' })
      return
    }
    activity.value = undefined
    void request.run()
  },
  { immediate: true },
)

const title = computed(() => (meta.value ? resolveText(meta.value.title, currentLocale.value) : ''))
const summary = computed(() =>
  meta.value ? resolveText(meta.value.summary, currentLocale.value) : '',
)

const related = computed(() => {
  if (!meta.value) return []
  return CURATED_CATALOG.filter((item) => item.slug !== meta.value!.slug)
    .sort((a, b) => Number(b.type === meta.value!.type) - Number(a.type === meta.value!.type))
    .slice(0, 3)
})

const entry = computed(() => (activity.value ? registry[activity.value.type] : undefined))
const playerLocale = computed(() =>
  activity.value ? preferredLocale(activity.value, locale.value) : 'es',
)

watchEffect(() => {
  if (!meta.value) return
  const typeLabel = t(`activityTypes.${meta.value.type}.label`)
  applyPageSeo({
    title: `${title.value} — ${typeLabel} | Ludix`,
    description: summary.value,
    path: `/explorar/${meta.value.slug}`,
  })
})

async function useAsTemplate() {
  if (!activity.value || cloning.value) return
  cloning.value = true
  try {
    const copy = cloneCuratedActivity(activity.value)
    await (await activeStorage()).save(copy)
    await router.push({ name: 'edit', params: { id: copy.id } })
  } catch {
    toasts.error(t('explore.cloneError'), () => void useAsTemplate())
  } finally {
    cloning.value = false
  }
}

async function toggleOffline() {
  if (!meta.value || isSaving(meta.value.slug)) return
  if (isDownloaded(meta.value.slug)) {
    try {
      await removeDownload(meta.value.slug)
      toasts.success(t('downloads.removed', { title: title.value }))
    } catch {
      toasts.error(t('downloads.removeError'))
    }
    return
  }
  try {
    await saveForOffline(meta.value, activity.value)
    toasts.success(t('downloads.savedToast', { title: title.value }))
  } catch {
    toasts.error(t('downloads.saveError'), () => void toggleOffline())
  }
}

async function shareCurated() {
  if (!meta.value) return
  const url = `${publicOrigin()}/explorar/${meta.value.slug}`
  try {
    const result = await nativeShare({
      title: title.value,
      text: summary.value,
      url,
    })
    if (result === 'unsupported') {
      await navigator.clipboard.writeText(url)
      toasts.success(t('export.copied'))
    }
  } catch {
    // User dismissed or share unavailable.
  }
}

async function downloadOffline() {
  if (!activity.value || downloading.value) return
  downloading.value = true
  try {
    const player = await fetchPlayerAssets(activity.value.type, import.meta.env.BASE_URL)
    const html = buildActivityHtml(activity.value, player)
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    const link = document.createElement('a')
    link.href = url
    link.download = exportFileName(title.value)
    link.click()
    URL.revokeObjectURL(url)
  } catch {
    toasts.error(t('export.downloadError'), () => void downloadOffline())
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <article v-if="meta" class="space-y-8">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <RouterLink
        :to="{ name: 'explore' }"
        class="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <span aria-hidden="true">←</span>
        {{ t('explore.backToExplore') }}
      </RouterLink>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-btn border px-4 text-sm font-semibold transition-colors disabled:opacity-60"
          :class="
            isDownloaded(meta.slug)
              ? 'border-brand/30 bg-brand-soft text-brand-ink hover:border-brand'
              : 'border-line-strong bg-white text-ink hover:border-ink'
          "
          :disabled="!activity || isSaving(meta.slug)"
          :aria-busy="isSaving(meta.slug)"
          @click="toggleOffline"
        >
          {{
            isSaving(meta.slug)
              ? t('downloads.saving')
              : isDownloaded(meta.slug)
                ? t('downloads.savedOffline')
                : t('downloads.saveOffline')
          }}
        </button>
        <button
          v-if="showNativeShare"
          type="button"
          :class="secondaryButtonClass"
          @click="shareCurated"
        >
          {{ t('share.nativeShare') }}
        </button>
        <button
          type="button"
          :class="secondaryButtonClass"
          :disabled="!activity || downloading"
          :aria-busy="downloading"
          @click="downloadOffline"
        >
          {{ downloading ? t('export.generating') : t('explore.downloadOffline') }}
        </button>
        <button
          type="button"
          :class="primaryButtonClass"
          :disabled="!activity || cloning"
          :aria-busy="cloning"
          @click="useAsTemplate"
        >
          {{ cloning ? t('explore.cloning') : t('explore.useTemplate') }}
        </button>
      </div>
    </div>

    <header class="space-y-2">
      <div class="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span class="rounded-md bg-brand-soft px-2 py-0.5 text-brand-ink">
          {{ t(`activityTypes.${meta.type}.label`) }}
        </span>
        <span class="rounded-md bg-sand px-2 py-0.5 text-ink">
          {{ t(`explore.subjects.${meta.subject}`) }}
        </span>
        <span class="rounded-md border border-line px-2 py-0.5 text-ink-muted">
          {{ t(`explore.grades.${meta.grade}`) }}
        </span>
      </div>
      <h1 class="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        {{ title }}
      </h1>
      <p class="max-w-2xl text-base text-ink-muted">{{ summary }}</p>
    </header>

    <LoadError
      v-if="request.state.value === 'error' || (!activity && request.attempts.value > 1)"
      :title="t('play.loadError')"
      :attempts="request.attempts.value"
      :busy="request.state.value === 'loading'"
      @retry="request.retry"
    />

    <div
      v-else-if="request.state.value === 'loading'"
      class="mx-auto max-w-[40rem] space-y-4"
      aria-busy="true"
    >
      <span class="sr-only" role="status">{{ request.slow.value ? t('common.loading') : '' }}</span>
      <template v-if="request.slow.value">
        <SkeletonBlock class="h-10 w-2/3" />
        <SkeletonBlock class="h-64 w-full rounded-card" />
      </template>
    </div>

    <div
      v-else-if="activity && entry"
      class="mx-auto max-w-[40rem] overflow-hidden rounded-card border border-line bg-white shadow-[0_1px_3px_rgba(17,24,39,0.06)]"
    >
      <PlayerShell
        :key="activity.id"
        :activity="activity"
        :locale="playerLocale"
        :player="entry.Player"
      />
    </div>

    <!-- Relacionadas -->
    <section v-if="related.length" class="space-y-4 pt-4" aria-labelledby="related-title">
      <h2 id="related-title" class="font-display text-xl font-bold">
        {{ t('explore.moreExamples') }}
      </h2>
      <ul class="grid gap-3 sm:grid-cols-3">
        <li v-for="item in related" :key="item.slug">
          <RouterLink
            :to="{ name: 'explore-activity', params: { slug: item.slug } }"
            class="flex items-center gap-3 rounded-row border border-line bg-white p-3.5 text-ink hover:border-ink"
          >
            <TypeIcon :type="item.type" :size="36" />
            <span class="min-w-0 flex-1">
              <span class="block truncate font-display text-sm font-bold">
                {{ resolveText(item.title, currentLocale) }}
              </span>
              <span class="block text-xs text-ink-muted">
                {{ t(`activityTypes.${item.type}.label`) }}
              </span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </article>
</template>

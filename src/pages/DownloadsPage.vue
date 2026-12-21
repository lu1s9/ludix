<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { inputClass, primaryButtonClass, secondaryButtonClass } from '@/components/editorStyles'
import TypeIcon from '@/components/TypeIcon.vue'
import { useDownloads } from '@/composables/useDownloads'
import { toasts } from '@/composables/useToasts'
import { resolveText } from '@/core/activity'
import { cloneCuratedActivity } from '@/core/catalog'
import { formatBytes, type DownloadedActivity } from '@/core/downloads'
import { ACTIVITY_TYPES, type ActivityType, type Locale } from '@/core/types'
import { activeStorage } from '@/session'

const { t, locale } = useI18n()
const router = useRouter()
const { items, loaded, count, totalBytes, removeDownload, clearDownloads } = useDownloads()

const currentLocale = computed<Locale>(() => (locale.value === 'en' ? 'en' : 'es'))
const query = ref('')
const selectedType = ref<ActivityType | 'all'>('all')
const cloningSlug = ref<string>()
const clearingAll = ref(false)
const clearBusy = ref(false)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return items.value.filter((item) => {
    if (selectedType.value !== 'all' && item.activity.type !== selectedType.value) return false
    if (!q) return true
    const haystack = [
      resolveText(item.activity.title, currentLocale.value),
      resolveText(item.summary, currentLocale.value),
      t(`activityTypes.${item.activity.type}.label`),
      t(`explore.subjects.${item.subject}`),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
})

const storageLabel = computed(() => formatBytes(totalBytes.value, currentLocale.value))

function titleOf(item: DownloadedActivity): string {
  return resolveText(item.activity.title, currentLocale.value) || t('common.untitled')
}

function summaryOf(item: DownloadedActivity): string {
  return resolveText(item.summary, currentLocale.value)
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(locale.value, { dateStyle: 'medium' })
}

async function useAsTemplate(item: DownloadedActivity) {
  if (cloningSlug.value) return
  cloningSlug.value = item.slug
  try {
    const copy = cloneCuratedActivity(item.activity)
    await (await activeStorage()).save(copy)
    await router.push({ name: 'edit', params: { id: copy.id } })
  } catch {
    toasts.error(t('explore.cloneError'), () => void useAsTemplate(item))
  } finally {
    cloningSlug.value = undefined
  }
}

async function removeItem(item: DownloadedActivity) {
  try {
    await removeDownload(item.slug)
    toasts.success(t('downloads.removed', { title: titleOf(item) }))
  } catch {
    toasts.error(t('downloads.removeError'))
  }
}

async function confirmClearAll() {
  if (clearBusy.value) return
  clearBusy.value = true
  try {
    await clearDownloads()
    clearingAll.value = false
    toasts.success(t('downloads.cleared'))
  } catch {
    toasts.error(t('downloads.removeError'))
  } finally {
    clearBusy.value = false
  }
}
</script>

<template>
  <div class="space-y-8">
    <header class="ludix-grid rounded-[22px] border border-line bg-paper px-5 py-7 sm:px-8 sm:py-9">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="max-w-2xl space-y-3">
          <p
            class="inline-flex items-center gap-2 text-xs font-bold tracking-[0.07em] text-brand-ink uppercase"
          >
            <span class="size-2 flex-none rounded-[2px] bg-brand" aria-hidden="true" />
            {{ t('downloads.badge') }}
          </p>
          <h1 class="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            {{ t('downloads.title') }}
          </h1>
          <p class="text-[17px] leading-relaxed text-ink-muted">
            {{ t('downloads.subtitle') }}
          </p>
          <p v-if="count > 0" class="text-sm font-semibold text-ink">
            {{ t('downloads.summary', { count, size: storageLabel }, count) }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <RouterLink :to="{ name: 'explore' }" :class="primaryButtonClass">
            {{ t('downloads.browseMore') }}
          </RouterLink>
          <button
            v-if="count > 0"
            type="button"
            class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-btn border border-danger/30 bg-white px-4 text-sm font-semibold text-danger hover:border-danger hover:bg-danger-soft"
            @click="clearingAll = true"
          >
            {{ t('downloads.clearAll') }}
          </button>
        </div>
      </div>
    </header>

    <section
      v-if="count > 0"
      class="flex flex-col gap-3 rounded-card border border-line bg-white p-4 sm:flex-row sm:items-end"
      :aria-label="t('downloads.filtersLabel')"
    >
      <label class="flex-1">
        <span class="block text-xs font-semibold text-ink-muted">{{
          t('explore.searchLabel')
        }}</span>
        <input
          v-model="query"
          type="search"
          :class="[inputClass, 'mt-1']"
          :placeholder="t('explore.searchPlaceholder')"
        />
      </label>

      <label class="sm:w-52">
        <span class="block text-xs font-semibold text-ink-muted">{{ t('explore.typeLabel') }}</span>
        <select v-model="selectedType" :class="[inputClass, 'mt-1']">
          <option value="all">{{ t('explore.allTypes') }}</option>
          <option v-for="type in ACTIVITY_TYPES" :key="type" :value="type">
            {{ t(`activityTypes.${type}.label`) }}
          </option>
        </select>
      </label>
    </section>

    <section
      v-if="loaded && count === 0"
      class="flex flex-col items-center gap-4 rounded-[22px] border-2 border-dashed border-line-strong bg-white px-6 py-14 text-center"
    >
      <span
        class="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink"
        aria-hidden="true"
      >
        <svg
          class="size-7"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 3v12M7 10l5 5 5-5M5 19h14" />
        </svg>
      </span>
      <h2 class="font-display text-2xl font-bold">{{ t('downloads.emptyTitle') }}</h2>
      <p class="max-w-md text-[15px] leading-relaxed text-ink-muted">
        {{ t('downloads.emptyHint') }}
      </p>
      <RouterLink :to="{ name: 'explore' }" :class="[primaryButtonClass, 'mt-1']">
        {{ t('downloads.goExplore') }}
      </RouterLink>
    </section>

    <div
      v-else-if="loaded && filtered.length === 0"
      class="rounded-card border border-dashed border-line-strong bg-white px-6 py-10 text-center"
    >
      <p class="text-base font-semibold text-ink">{{ t('explore.empty') }}</p>
      <button
        type="button"
        :class="[secondaryButtonClass, 'mt-4']"
        @click="((query = ''), (selectedType = 'all'))"
      >
        {{ t('explore.clearFilters') }}
      </button>
    </div>

    <ul
      v-else-if="filtered.length > 0"
      class="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-4"
    >
      <li
        v-for="item in filtered"
        :key="item.slug"
        class="flex flex-col gap-4 rounded-card border border-line bg-white p-5"
      >
        <div class="flex items-start justify-between gap-3">
          <TypeIcon :type="item.activity.type" :size="44" />
          <div class="flex flex-wrap justify-end gap-1.5 text-xs font-semibold">
            <span class="rounded-md bg-brand-soft px-2 py-0.5 text-brand-ink">
              {{ formatBytes(item.bytes, currentLocale) }}
            </span>
            <span class="rounded-md bg-sand px-2 py-0.5 text-ink">
              {{ t(`explore.subjects.${item.subject}`) }}
            </span>
          </div>
        </div>

        <div class="space-y-1.5">
          <p class="text-xs font-semibold text-ink-muted">
            {{ t(`activityTypes.${item.activity.type}.label`) }} ·
            {{ t('downloads.savedOn', { date: formatDate(item.downloadedAt) }) }}
          </p>
          <h2 class="font-display text-xl leading-snug font-bold text-ink">
            <RouterLink
              :to="{ name: 'download-play', params: { slug: item.slug } }"
              class="hover:underline"
            >
              {{ titleOf(item) }}
            </RouterLink>
          </h2>
          <p v-if="summaryOf(item)" class="text-[15px] leading-snug text-ink-muted">
            {{ summaryOf(item) }}
          </p>
        </div>

        <div class="mt-auto flex flex-wrap gap-2 pt-2">
          <RouterLink
            :to="{ name: 'download-play', params: { slug: item.slug } }"
            :class="[primaryButtonClass, 'flex-1']"
          >
            {{ t('common.play') }}
          </RouterLink>
          <button
            type="button"
            :class="[secondaryButtonClass, 'flex-1']"
            :disabled="cloningSlug !== undefined"
            :aria-busy="cloningSlug === item.slug"
            @click="useAsTemplate(item)"
          >
            {{ cloningSlug === item.slug ? t('explore.cloning') : t('explore.useTemplate') }}
          </button>
          <button
            type="button"
            class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-btn border border-line-strong bg-white px-3 text-sm font-semibold text-danger hover:border-danger hover:bg-danger-soft"
            :aria-label="t('downloads.removeNamed', { title: titleOf(item) })"
            @click="removeItem(item)"
          >
            {{ t('common.delete') }}
          </button>
        </div>
      </li>
    </ul>

    <ConfirmDialog
      :open="clearingAll"
      :title="t('downloads.clearAllTitle')"
      :confirm-label="t('downloads.clearAllConfirm')"
      :cancel-label="t('library.deleteCancel')"
      :busy="clearBusy"
      @confirm="confirmClearAll"
      @cancel="clearingAll = false"
    >
      <p>{{ t('downloads.clearAllWarning') }}</p>
    </ConfirmDialog>
  </div>
</template>

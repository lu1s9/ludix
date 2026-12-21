<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { inputClass, primaryButtonClass, secondaryButtonClass } from '@/components/editorStyles'
import TypeIcon from '@/components/TypeIcon.vue'
import { useDownloads } from '@/composables/useDownloads'
import { toasts } from '@/composables/useToasts'
import { resolveText } from '@/core/activity'
import {
  CATALOG_SUBJECTS,
  CURATED_CATALOG,
  cloneCuratedActivity,
  loadCuratedActivity,
  type CatalogSubject,
  type CuratedActivityMeta,
} from '@/core/catalog'
import { ACTIVITY_TYPES, type ActivityType, type Locale } from '@/core/types'
import { activeStorage } from '@/session'

const { t, locale } = useI18n()
const router = useRouter()
const { isDownloaded, isSaving, saveForOffline, removeDownload } = useDownloads()

const currentLocale = computed<Locale>(() => (locale.value === 'en' ? 'en' : 'es'))
const selectedType = ref<ActivityType | 'all'>('all')
const selectedSubject = ref<CatalogSubject | 'all'>('all')
const query = ref('')
const cloningSlug = ref<string>()

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return CURATED_CATALOG.filter((item) => {
    if (selectedType.value !== 'all' && item.type !== selectedType.value) return false
    if (selectedSubject.value !== 'all' && item.subject !== selectedSubject.value) return false
    if (!q) return true
    const haystack = [
      resolveText(item.title, currentLocale.value),
      resolveText(item.summary, currentLocale.value),
      t(`activityTypes.${item.type}.label`),
      t(`explore.subjects.${item.subject}`),
      t(`explore.grades.${item.grade}`),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
})

function itemTitle(item: CuratedActivityMeta): string {
  return resolveText(item.title, currentLocale.value)
}

function itemSummary(item: CuratedActivityMeta): string {
  return resolveText(item.summary, currentLocale.value)
}

async function useAsTemplate(slug: string) {
  if (cloningSlug.value) return
  cloningSlug.value = slug
  try {
    const loaded = await loadCuratedActivity(slug)
    if (!loaded) throw new Error('Curated activity not found')
    const copy = cloneCuratedActivity(loaded)
    await (await activeStorage()).save(copy)
    await router.push({ name: 'edit', params: { id: copy.id } })
  } catch {
    toasts.error(t('explore.cloneError'), () => void useAsTemplate(slug))
  } finally {
    cloningSlug.value = undefined
  }
}

async function toggleOffline(item: CuratedActivityMeta) {
  if (isSaving(item.slug)) return
  if (isDownloaded(item.slug)) {
    try {
      await removeDownload(item.slug)
      toasts.success(t('downloads.removed', { title: itemTitle(item) }))
    } catch {
      toasts.error(t('downloads.removeError'))
    }
    return
  }
  try {
    await saveForOffline(item)
    toasts.success(t('downloads.savedToast', { title: itemTitle(item) }))
  } catch {
    toasts.error(t('downloads.saveError'), () => void toggleOffline(item))
  }
}

function resetFilters() {
  selectedType.value = 'all'
  selectedSubject.value = 'all'
  query.value = ''
}
</script>

<template>
  <div class="space-y-8">
    <header class="ludix-grid rounded-[22px] border border-line bg-paper px-5 py-7 sm:px-8 sm:py-9">
      <div class="max-w-3xl space-y-3">
        <p
          class="inline-flex items-center gap-2 text-xs font-bold tracking-[0.07em] text-brand-ink uppercase"
        >
          <span class="size-2 flex-none rounded-[2px] bg-brand" aria-hidden="true" />
          {{ t('explore.badge', { count: CURATED_CATALOG.length }) }}
        </p>
        <h1 class="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
          {{ t('explore.title') }}
        </h1>
        <p class="max-w-2xl text-[17px] leading-relaxed text-ink-muted">
          {{ t('explore.subtitle') }}
        </p>
      </div>
    </header>

    <!-- Filtros -->
    <section
      class="flex flex-col gap-3 rounded-card border border-line bg-white p-4 sm:flex-row sm:items-end"
      :aria-label="t('explore.filtersLabel')"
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

      <label class="sm:w-48">
        <span class="block text-xs font-semibold text-ink-muted">
          {{ t('explore.subjectLabel') }}
        </span>
        <select v-model="selectedSubject" :class="[inputClass, 'mt-1']">
          <option value="all">{{ t('explore.allSubjects') }}</option>
          <option v-for="subject in CATALOG_SUBJECTS" :key="subject" :value="subject">
            {{ t(`explore.subjects.${subject}`) }}
          </option>
        </select>
      </label>
    </section>

    <!-- Resultados -->
    <div
      v-if="filtered.length === 0"
      class="rounded-card border border-dashed border-line-strong bg-white px-6 py-12 text-center"
    >
      <p class="text-base font-semibold text-ink">{{ t('explore.empty') }}</p>
      <button type="button" :class="[secondaryButtonClass, 'mt-4']" @click="resetFilters">
        {{ t('explore.clearFilters') }}
      </button>
    </div>

    <ul v-else class="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-4">
      <li
        v-for="item in filtered"
        :key="item.slug"
        class="flex flex-col gap-4 rounded-card border border-line bg-white p-5"
      >
        <div class="flex items-start justify-between gap-3">
          <TypeIcon :type="item.type" :size="44" />
          <div class="flex flex-wrap justify-end gap-1.5 text-xs font-semibold">
            <span class="rounded-md bg-sand px-2 py-0.5 text-ink">
              {{ t(`explore.subjects.${item.subject}`) }}
            </span>
            <span class="rounded-md border border-line px-2 py-0.5 text-ink-muted">
              {{ t(`explore.grades.${item.grade}`) }}
            </span>
          </div>
        </div>

        <div class="space-y-1.5">
          <p class="text-xs font-semibold text-ink-muted">
            {{ t(`activityTypes.${item.type}.label`) }}
            <span v-if="item.locales.length > 1"> · ES / EN</span>
          </p>
          <h2 class="font-display text-xl leading-snug font-bold text-ink">
            <RouterLink
              :to="{ name: 'explore-activity', params: { slug: item.slug } }"
              class="hover:underline"
            >
              {{ itemTitle(item) }}
            </RouterLink>
          </h2>
          <p class="text-[15px] leading-snug text-ink-muted">
            {{ itemSummary(item) }}
          </p>
        </div>

        <div class="mt-auto space-y-2 pt-2">
          <div class="flex flex-wrap gap-2">
            <RouterLink
              :to="{ name: 'explore-activity', params: { slug: item.slug } }"
              :class="[primaryButtonClass, 'flex-1']"
            >
              {{ t('common.play') }}
            </RouterLink>
            <button
              type="button"
              :class="[secondaryButtonClass, 'flex-1']"
              :disabled="cloningSlug !== undefined"
              :aria-busy="cloningSlug === item.slug"
              @click="useAsTemplate(item.slug)"
            >
              {{ cloningSlug === item.slug ? t('explore.cloning') : t('explore.useTemplate') }}
            </button>
          </div>
          <button
            type="button"
            class="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-btn border px-3 text-sm font-semibold transition-colors disabled:opacity-60"
            :class="
              isDownloaded(item.slug)
                ? 'border-brand/30 bg-brand-soft text-brand-ink hover:border-brand'
                : 'border-line bg-paper text-ink-muted hover:border-ink hover:text-ink'
            "
            :disabled="isSaving(item.slug)"
            :aria-busy="isSaving(item.slug)"
            @click="toggleOffline(item)"
          >
            <svg
              class="size-4 flex-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path v-if="isDownloaded(item.slug)" d="M5 13l4 4L19 7" />
              <path v-else d="M12 3v12M7 10l5 5 5-5M5 19h14" />
            </svg>
            {{
              isSaving(item.slug)
                ? t('downloads.saving')
                : isDownloaded(item.slug)
                  ? t('downloads.savedOffline')
                  : t('downloads.saveOffline')
            }}
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

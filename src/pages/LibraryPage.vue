<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconOf } from '@/activities/catalog'
import { storage } from '@/core/storage'
import type { Activity } from '@/core/types'

const { t, locale } = useI18n()

const activities = ref<Activity[]>()
const failed = ref(false)

async function load() {
  try {
    activities.value = await storage.list()
  } catch {
    failed.value = true
  }
}

async function remove(activity: Activity) {
  const title = activity.title || t('common.untitled')
  if (!window.confirm(t('library.confirmDelete', { title }))) return
  await storage.remove(activity.id)
  await load()
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(locale.value, { dateStyle: 'medium' })
}

onMounted(load)

const actionClass =
  'rounded px-2 py-1 text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
</script>

<template>
  <h1 class="text-2xl font-bold tracking-tight">{{ t('library.title') }}</h1>

  <p v-if="failed" class="mt-6 text-red-700" role="alert">{{ t('library.loadError') }}</p>
  <p v-else-if="!activities" class="mt-6 text-slate-600">{{ t('common.loading') }}</p>

  <div v-else-if="activities.length === 0" class="mt-6">
    <p class="text-slate-600">{{ t('library.empty') }}</p>
    <RouterLink
      :to="{ name: 'home' }"
      class="mt-3 inline-block font-medium text-indigo-700 hover:underline"
    >
      {{ t('library.createFirst') }}
    </RouterLink>
  </div>

  <ul v-else class="mt-6 space-y-3">
    <li
      v-for="activity in activities"
      :key="activity.id"
      class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
    >
      <div class="flex min-w-0 items-center gap-3">
        <span class="text-2xl" aria-hidden="true">{{ iconOf(activity.type) }}</span>
        <div class="min-w-0">
          <p class="truncate font-semibold">{{ activity.title || t('common.untitled') }}</p>
          <p class="text-sm text-slate-500">
            {{ t(`activityTypes.${activity.type}.label`) }} ·
            {{ t('library.updated', { date: formatDate(activity.updatedAt) }) }}
          </p>
        </div>
      </div>
      <div class="flex items-center gap-1">
        <RouterLink
          :to="{ name: 'play', params: { id: activity.id } }"
          :class="[actionClass, 'text-indigo-700']"
        >
          {{ t('common.play') }}
        </RouterLink>
        <RouterLink
          :to="{ name: 'edit', params: { id: activity.id } }"
          :class="[actionClass, 'text-indigo-700']"
        >
          {{ t('common.edit') }}
        </RouterLink>
        <button type="button" :class="[actionClass, 'text-red-700']" @click="remove(activity)">
          {{ t('common.delete') }}
        </button>
      </div>
    </li>
  </ul>
</template>

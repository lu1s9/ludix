<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { iconOf } from '@/activities/catalog'
import { useRouter } from 'vue-router'
import { resolveText } from '@/core/activity'
import { importActivityJson } from '@/core/importJson'
import type { Activity, Locale } from '@/core/types'
import { activeStorage, cloudStorage, deviceStorage, user } from '@/session'

const { t, locale } = useI18n()
const router = useRouter()

const activities = ref<Activity[]>()
const failed = ref(false)
/** Activities still on this device while signed in to an account. */
const onDevice = ref<Activity[]>([])
const moveState = ref<'idle' | 'working' | 'error'>('idle')

/** The title in the app's language, or in whichever language it was written. */
function titleOf(activity: Activity): string {
  return resolveText(activity.title, locale.value as Locale) || t('common.untitled')
}

async function load() {
  failed.value = false
  try {
    activities.value = await (await activeStorage()).list()
    onDevice.value = cloudStorage.value ? await deviceStorage.list() : []
  } catch {
    failed.value = true
  }
}

async function remove(activity: Activity) {
  const title = titleOf(activity)
  if (!window.confirm(t('library.confirmDelete', { title }))) return
  await (await activeStorage()).remove(activity.id)
  await load()
}

/** Copies the device's activities to the account, removing each once it is safely there. */
async function moveToAccount() {
  const cloud = cloudStorage.value
  if (!cloud) return
  moveState.value = 'working'
  try {
    for (const activity of onDevice.value) {
      // Same activity already in the account and at least as recent: keep that one.
      const existing = await cloud.get(activity.id)
      if (!existing || existing.updatedAt < activity.updatedAt) await cloud.save(activity)
      await deviceStorage.remove(activity.id)
    }
    moveState.value = 'idle'
  } catch {
    moveState.value = 'error'
  }
  await load()
}

const importFailed = ref(false)

/** Adds a copy of an activity from a JSON file exported by the app. */
async function importFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  importFailed.value = false
  // Far beyond any real activity; avoids reading a huge file by mistake.
  const imported =
    file.size <= 20_000_000 ? importActivityJson(await file.text()) : { ok: false as const }
  if (!imported.ok) {
    importFailed.value = true
    return
  }
  try {
    await (await activeStorage()).save(imported.activity)
    await router.push({ name: 'edit', params: { id: imported.activity.id } })
  } catch {
    importFailed.value = true
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(locale.value, { dateStyle: 'medium' })
}

// Signing in or out switches between the device and the account.
onMounted(load)
watch(() => user.value?.id, load)

const actionClass =
  'rounded px-2 py-1 text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-bold tracking-tight">{{ t('library.title') }}</h1>
    <label
      class="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-600 hover:bg-slate-100"
    >
      {{ t('library.import') }}
      <input type="file" accept=".json,application/json" class="sr-only" @change="importFile" />
    </label>
  </div>
  <p v-if="importFailed" class="mt-2 text-sm text-red-700" role="alert">
    {{ t('library.importError') }}
  </p>
  <p v-if="user" class="mt-1 text-sm text-slate-500">
    {{ t('library.inAccount', { email: user.email }) }}
  </p>

  <div
    v-if="onDevice.length > 0"
    class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4"
  >
    <p class="text-sm">{{ t('library.onDevice', onDevice.length) }}</p>
    <button
      type="button"
      class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-wait disabled:opacity-60"
      :disabled="moveState === 'working'"
      @click="moveToAccount"
    >
      {{ t('library.moveToAccount') }}
    </button>
    <p v-if="moveState === 'error'" class="w-full text-sm text-red-700" role="alert">
      {{ t('library.moveError') }}
    </p>
  </div>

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
          <p class="truncate font-semibold">{{ titleOf(activity) }}</p>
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
        <RouterLink
          :to="{ name: 'print', params: { id: activity.id } }"
          :class="[actionClass, 'text-indigo-700']"
        >
          {{ t('print.print') }}
        </RouterLink>
        <button type="button" :class="[actionClass, 'text-red-700']" @click="remove(activity)">
          {{ t('common.delete') }}
        </button>
      </div>
    </li>
  </ul>
</template>

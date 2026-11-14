<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { activityCatalog } from '@/activities/catalog'
import { registry } from '@/activities/registry'
import { createActivity } from '@/core/activity'
import type { ActivityType, Locale } from '@/core/types'
import { activeStorage } from '@/session'

const REPOSITORY_URL = 'https://github.com/lu1s9/creador-recursos-educativos'

const { t, locale } = useI18n()
const router = useRouter()

async function create(type: ActivityType) {
  const definition = registry[type]
  if (!definition) return
  // A new activity is written in the language the app is being used in.
  const activity = createActivity(type, definition.createDefaultContent(), locale.value as Locale)
  await (await activeStorage()).save(activity)
  await router.push({ name: 'edit', params: { id: activity.id } })
}
</script>

<template>
  <section class="max-w-2xl">
    <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">{{ t('home.title') }}</h1>
    <p class="mt-4 text-lg text-slate-600">{{ t('home.subtitle') }}</p>
  </section>

  <section class="mt-12">
    <h2 class="text-xl font-semibold">{{ t('home.typesTitle') }}</h2>
    <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="item in activityCatalog"
        :key="item.type"
        class="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
      >
        <div class="flex items-start justify-between gap-3">
          <span class="text-3xl" aria-hidden="true">{{ item.icon }}</span>
          <span
            v-if="!registry[item.type]"
            class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800"
          >
            {{ t('home.comingSoon') }}
          </span>
        </div>
        <h3 class="mt-3 font-semibold">{{ t(`activityTypes.${item.type}.label`) }}</h3>
        <p class="mt-1 flex-1 text-sm text-slate-600">
          {{ t(`activityTypes.${item.type}.description`) }}
        </p>
        <button
          v-if="registry[item.type]"
          type="button"
          class="mt-4 self-start rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          @click="create(item.type)"
        >
          {{ t('home.create') }}
        </button>
      </li>
    </ul>
  </section>

  <section class="mt-16">
    <h2 class="text-xl font-semibold">{{ t('about.howTitle') }}</h2>
    <ol class="mt-4 grid gap-4 sm:grid-cols-3">
      <li
        v-for="(step, index) in ['create', 'play', 'share'] as const"
        :key="step"
        class="rounded-xl border border-slate-200 bg-white p-5"
      >
        <span
          class="flex size-8 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white"
          aria-hidden="true"
        >
          {{ index + 1 }}
        </span>
        <h3 class="mt-3 font-semibold">{{ t(`about.steps.${step}.title`) }}</h3>
        <p class="mt-1 text-sm text-slate-600">{{ t(`about.steps.${step}.text`) }}</p>
      </li>
    </ol>
  </section>

  <section class="mt-16 max-w-2xl">
    <h2 class="text-xl font-semibold">{{ t('about.whyTitle') }}</h2>
    <ul class="mt-4 space-y-3">
      <li v-for="point in ['free', 'noAccount', 'yours', 'open'] as const" :key="point">
        <strong>{{ t(`about.points.${point}.title`) }}</strong>
        <span class="text-slate-600"> {{ t(`about.points.${point}.text`) }}</span>
      </li>
    </ul>
    <p class="mt-6">
      <a :href="REPOSITORY_URL" class="font-medium text-indigo-700 hover:underline">
        {{ t('about.repository') }}
      </a>
    </p>
  </section>
</template>

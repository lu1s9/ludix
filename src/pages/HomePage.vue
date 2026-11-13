<script setup lang="ts">
import { activityCatalog } from '@/activities/catalog'
</script>

<template>
  <section class="max-w-2xl">
    <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">{{ $t('home.title') }}</h1>
    <p class="mt-4 text-lg text-slate-600">{{ $t('home.subtitle') }}</p>
  </section>

  <section class="mt-12">
    <h2 class="text-xl font-semibold">{{ $t('home.typesTitle') }}</h2>
    <ul class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="item in activityCatalog"
        :key="item.type"
        class="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div class="flex items-start justify-between gap-3">
          <span class="text-3xl" aria-hidden="true">{{ item.icon }}</span>
          <span
            v-if="!item.available"
            class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800"
          >
            {{ $t('home.comingSoon') }}
          </span>
        </div>
        <h3 class="mt-3 font-semibold">{{ $t(`activityTypes.${item.type}.label`) }}</h3>
        <p class="mt-1 text-sm text-slate-600">
          {{ $t(`activityTypes.${item.type}.description`) }}
        </p>
      </li>
    </ul>
  </section>
</template>

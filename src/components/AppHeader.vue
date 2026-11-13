<script setup lang="ts">
import LocaleSwitcher from './LocaleSwitcher.vue'
</script>

<template>
  <header class="border-b border-slate-200 bg-white">
    <div
      class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"
    >
      <RouterLink :to="{ name: 'home' }" class="text-lg font-semibold text-indigo-700">
        {{ $t('app.name') }}
      </RouterLink>
      <div class="flex items-center gap-4">
        <RouterLink
          :to="{ name: 'library' }"
          class="rounded text-sm font-medium text-slate-700 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          active-class="text-indigo-700"
        >
          {{ $t('nav.myActivities') }}
        </RouterLink>
        <LocaleSwitcher />
      </div>
    </div>
  </header>
</template>

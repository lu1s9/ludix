<script setup lang="ts">
import LocaleSwitcher from './LocaleSwitcher.vue'
</script>

<template>
  <header class="border-b border-slate-200 bg-white">
    <div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
      <RouterLink to="/" class="text-lg font-semibold text-indigo-700">
        {{ $t('app.name') }}
      </RouterLink>
      <LocaleSwitcher />
    </div>
  </header>
</template>

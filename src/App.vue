<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import { framed } from '@/router'
</script>

<template>
  <!-- Pages meant to be embedded in other sites show no header or footer. -->
  <RouterView v-if="$route.meta.bare" />
  <div v-else-if="!framed" class="flex min-h-screen flex-col">
    <AppHeader class="print:hidden" />
    <main class="mx-auto w-full max-w-5xl flex-1 px-4 py-10 print:max-w-none print:p-0">
      <RouterView />
    </main>
    <footer
      class="border-t border-slate-200 px-4 py-6 text-center text-sm text-slate-500 print:hidden"
    >
      {{ $t('footer.license') }}
    </footer>
  </div>
</template>

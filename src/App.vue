<script setup lang="ts">
import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { framed } from '@/router'

const { t } = useI18n()
const route = useRoute()

// Each page names itself in the browser tab, in the language of the app.
watchEffect(() => {
  const page = typeof route.meta.title === 'string' ? `${t(route.meta.title)} · ` : ''
  document.title = page + t('app.name')
})
</script>

<template>
  <!-- Pages meant to be embedded in other sites show no header or footer. -->
  <RouterView v-if="$route.meta.bare" />
  <div v-else-if="!framed" class="flex min-h-screen flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-indigo-700 focus:shadow"
    >
      {{ t('app.skipToContent') }}
    </a>
    <AppHeader class="print:hidden" />
    <main
      id="main"
      tabindex="-1"
      class="mx-auto w-full max-w-5xl flex-1 px-4 py-10 print:max-w-none print:p-0"
    >
      <RouterView />
    </main>
    <footer
      class="border-t border-slate-200 px-4 py-6 text-center text-sm text-slate-500 print:hidden"
    >
      {{ $t('footer.license') }}
    </footer>
  </div>
</template>

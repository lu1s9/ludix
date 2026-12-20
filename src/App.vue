<script setup lang="ts">
import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import ToastHost from '@/components/ToastHost.vue'
import { applyPageSeo } from '@/core/seo'
import { framed } from '@/router'

const { t } = useI18n()
const route = useRoute()

// Each page sets its title, canonical URL and indexing policy in the active language.
watchEffect(() => {
  if (route.meta.ownSeo === true) return
  const page = typeof route.meta.title === 'string' ? `${t(route.meta.title)} · ` : ''
  const title = route.name === 'home' ? t('seo.homeTitle') : page + t('app.name')
  const description =
    route.name === 'privacy'
      ? t('legal.privacy.intro')
      : route.name === 'terms'
        ? t('legal.terms.intro')
        : route.name === 'explore'
          ? t('explore.seoDescription')
          : t('seo.homeDescription')
  applyPageSeo({
    title,
    description,
    path: route.path,
    noindex: route.meta.noindex === true,
  })
})
</script>

<template>
  <!-- Pages meant to be embedded in other sites show no header or footer. -->
  <RouterView v-if="$route.meta.bare" />
  <div v-else-if="!framed" class="flex min-h-screen flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-ink focus:shadow"
    >
      {{ t('app.skipToContent') }}
    </a>
    <AppHeader class="print:hidden" />
    <!-- The editor is wider than the other pages and brings its own bar on top. -->
    <main
      id="main"
      tabindex="-1"
      class="mx-auto w-full flex-1 px-4 sm:px-6 print:max-w-none print:p-0"
      :class="$route.meta.wide ? 'max-w-340 pb-10' : 'max-w-280 py-10'"
    >
      <RouterView />
    </main>
    <footer class="border-t border-line print:hidden">
      <div
        class="mx-auto flex flex-wrap justify-between gap-3 px-4 py-5 text-sm text-ink-muted sm:px-6"
        :class="$route.meta.wide ? 'max-w-340' : 'max-w-280'"
      >
        <span>{{ $t('footer.license') }}</span>
        <nav class="flex flex-wrap items-center gap-4" :aria-label="$t('footer.links')">
          <RouterLink to="/privacy" class="underline underline-offset-4 hover:text-ink">
            {{ $t('legal.privacy.title') }}
          </RouterLink>
          <RouterLink to="/terms" class="underline underline-offset-4 hover:text-ink">
            {{ $t('legal.terms.title') }}
          </RouterLink>
          <a
            href="https://github.com/lu1s9/ludix"
            class="underline underline-offset-4 hover:text-ink"
          >
            {{ $t('about.repository') }}
          </a>
        </nav>
      </div>
    </footer>
  </div>
  <ToastHost />
</template>

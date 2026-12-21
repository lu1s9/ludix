<script setup lang="ts">
import { useRouter } from 'vue-router'
import { cloudEnabled } from '@/cloud/client'
import { useDownloads } from '@/composables/useDownloads'
import { signOut, user } from '@/session'
import AppLogo from './AppLogo.vue'
import LocaleSwitcher from './LocaleSwitcher.vue'

const router = useRouter()
const { count: downloadsCount } = useDownloads()

async function leave() {
  await signOut()
  await router.push({ name: 'home' })
}

const linkClass =
  'inline-flex min-h-11 items-center rounded-btn px-3.5 text-[15px] font-medium text-ink hover:bg-sand'
</script>

<template>
  <header class="border-b border-line bg-paper">
    <!-- As wide as the page below it: the Editor is wider than the rest. -->
    <div
      class="mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6 sm:py-4"
      :class="$route.meta.wide ? 'max-w-340' : 'max-w-280'"
    >
      <RouterLink
        :to="{ name: 'home' }"
        class="flex min-h-11 items-center gap-2.5 rounded-btn text-ink"
        :aria-label="$t('nav.home')"
      >
        <AppLogo />
        <span class="font-display text-2xl font-extrabold tracking-tight">
          {{ $t('app.name') }}
        </span>
      </RouterLink>
      <nav class="flex flex-wrap items-center gap-2" :aria-label="$t('nav.main')">
        <RouterLink :to="{ name: 'explore' }" :class="linkClass" active-class="bg-sand">
          {{ $t('nav.explore') }}
        </RouterLink>
        <RouterLink
          :to="{ name: 'downloads' }"
          :class="[linkClass, 'gap-1.5']"
          active-class="bg-sand"
        >
          <span>{{ $t('nav.downloads') }}</span>
          <span
            v-if="downloadsCount > 0"
            class="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand-ink"
          >
            {{ downloadsCount }}
          </span>
        </RouterLink>
        <RouterLink :to="{ name: 'library' }" :class="linkClass" active-class="bg-sand">
          {{ $t('nav.myActivities') }}
        </RouterLink>
        <template v-if="cloudEnabled">
          <button v-if="user" type="button" :class="linkClass" @click="leave">
            {{ $t('nav.signOut') }}
          </button>
          <RouterLink v-else :to="{ name: 'login' }" :class="linkClass" active-class="bg-sand">
            {{ $t('nav.signIn') }}
          </RouterLink>
        </template>
        <LocaleSwitcher />
      </nav>
    </div>
  </header>
</template>

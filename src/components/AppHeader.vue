<script setup lang="ts">
import { useRouter } from 'vue-router'
import { cloudEnabled } from '@/cloud/client'
import { signOut, user } from '@/session'
import LocaleSwitcher from './LocaleSwitcher.vue'

const router = useRouter()

async function leave() {
  await signOut()
  await router.push({ name: 'home' })
}

const linkClass =
  'rounded text-sm font-medium text-slate-700 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
</script>

<template>
  <header class="border-b border-slate-200 bg-white">
    <div
      class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"
    >
      <RouterLink :to="{ name: 'home' }" class="text-lg font-semibold text-indigo-700">
        {{ $t('app.name') }}
      </RouterLink>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <RouterLink :to="{ name: 'library' }" :class="linkClass" active-class="text-indigo-700">
          {{ $t('nav.myActivities') }}
        </RouterLink>
        <template v-if="cloudEnabled">
          <button v-if="user" type="button" :class="linkClass" @click="leave">
            {{ $t('nav.signOut') }}
          </button>
          <RouterLink
            v-else
            :to="{ name: 'login' }"
            :class="linkClass"
            active-class="text-indigo-700"
          >
            {{ $t('nav.signIn') }}
          </RouterLink>
        </template>
        <LocaleSwitcher />
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { cloudEnabled, googleSignInEnabled } from '@/cloud/client'
import { inputClass } from '@/components/editorStyles'
import { signInWithEmail, signInWithGoogle, user } from '@/session'

const { t } = useI18n()
const router = useRouter()

const email = ref('')
const state = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')

/** Where the sign-in link brings the person back to. */
const returnTo = `${window.location.origin}/activities`

async function sendLink() {
  state.value = 'sending'
  try {
    await signInWithEmail(email.value.trim(), returnTo)
    state.value = 'sent'
  } catch {
    state.value = 'error'
  }
}

async function useGoogle() {
  try {
    await signInWithGoogle(returnTo)
  } catch {
    state.value = 'error'
  }
}

// Already signed in (or just became so in another tab): nothing to do here.
watch(user, (current) => current && router.replace({ name: 'library' }), { immediate: true })

const buttonClass =
  'w-full rounded-md px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-wait disabled:opacity-60'
</script>

<template>
  <div class="mx-auto max-w-md">
    <h1 class="text-2xl font-bold tracking-tight">{{ t('login.title') }}</h1>
    <p class="mt-2 text-slate-600">{{ t('login.intro') }}</p>

    <p v-if="!cloudEnabled" class="mt-6 text-slate-600">{{ t('login.unavailable') }}</p>

    <div
      v-else-if="state === 'sent'"
      class="mt-6 rounded-xl border border-green-200 bg-green-50 p-4"
      role="status"
    >
      <p class="font-semibold">{{ t('login.sentTitle') }}</p>
      <p class="mt-1 text-sm">{{ t('login.sentBody', { email }) }}</p>
    </div>

    <template v-else>
      <form class="mt-6 space-y-3" @submit.prevent="sendLink">
        <div>
          <label for="login-email" class="font-medium">{{ t('login.email') }}</label>
          <input
            id="login-email"
            v-model="email"
            type="email"
            required
            autocomplete="email"
            :class="[inputClass, 'mt-1']"
          />
        </div>
        <button
          type="submit"
          :class="[buttonClass, 'bg-indigo-600 text-white hover:bg-indigo-700']"
          :disabled="state === 'sending'"
        >
          {{ t('login.sendLink') }}
        </button>
        <p class="text-sm text-slate-500">{{ t('login.noPassword') }}</p>
      </form>

      <button
        v-if="googleSignInEnabled"
        type="button"
        :class="[buttonClass, 'mt-4 border border-slate-300 bg-white hover:bg-slate-100']"
        @click="useGoogle"
      >
        {{ t('login.google') }}
      </button>

      <p v-if="state === 'error'" class="mt-3 text-sm text-red-700" role="alert">
        {{ t('login.error') }}
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { cloudEnabled, googleSignInEnabled } from '@/cloud/client'
import {
  fieldLabelClass,
  iconAttrs,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '@/components/editorStyles'
import { createCountdown } from '@/composables/useCountdown'
import { signInWithEmail, signInWithGoogle, user } from '@/session'

const { t } = useI18n()
const router = useRouter()

const email = ref('')
const state = ref<'idle' | 'sending' | 'sent' | 'error' | 'sendError'>('idle')

/** The service takes one request per minute: a failed one can be asked again after this. */
const RESEND_WAIT_S = 60
const { seconds: waitSeconds, start: startWait } = createCountdown()

/** Where the sign-in link brings the person back to. */
const returnTo = `${window.location.origin}/activities`

async function sendLink() {
  if (state.value === 'sending' || waitSeconds.value > 0) return
  state.value = 'sending'
  try {
    await signInWithEmail(email.value.trim(), returnTo)
    state.value = 'sent'
  } catch {
    // The email written stays in the field; the button shows the wait.
    state.value = 'sendError'
    startWait(RESEND_WAIT_S)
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

const envelopePath = 'M3 7l9 6 9-6'

/** What an account adds, each with its icon (fixed shapes, 24×24). */
const benefits = [
  {
    key: 'benefitCloud',
    paths: ['M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.5 12 3.5 3.5 0 0 0 6 19z'],
  },
  {
    key: 'benefitDevices',
    paths: [
      'M3.5 4h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 2 12.5v-7A1.5 1.5 0 0 1 3.5 4z',
      'M16.5 9h4a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 16.5 9z',
      'M6 18h6',
    ],
  },
  {
    key: 'benefitShare',
    paths: [
      'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    ],
  },
]
</script>

<template>
  <div class="mx-auto flex max-w-260 flex-wrap items-stretch gap-6">
    <section
      class="flex min-w-0 flex-[999_1_26rem] flex-col justify-center rounded-card border border-line bg-white p-6 sm:p-10"
    >
      <div v-if="cloudEnabled && state === 'sent'" role="status">
        <span
          class="flex size-16 items-center justify-center rounded-card bg-sand text-ink"
          aria-hidden="true"
        >
          <svg v-bind="iconAttrs" class="size-8">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path :d="envelopePath" />
          </svg>
        </span>
        <h1 class="mt-4.5 font-display text-3xl font-extrabold tracking-tight">
          {{ t('login.sentTitle') }}
        </h1>
        <p class="mt-3 leading-relaxed text-ink-muted">{{ t('login.sentBody', { email }) }}</p>
        <ol class="mt-4.5 list-decimal space-y-2 rounded-row bg-paper py-4 pr-4.5 pl-9 text-[15px]">
          <li>{{ t('login.sentStep1') }}</li>
          <li>{{ t('login.sentStep2') }}</li>
          <li>{{ t('login.sentStep3') }}</li>
        </ol>
      </div>

      <template v-else>
        <h1 class="font-display text-4xl font-extrabold tracking-tight">{{ t('login.title') }}</h1>
        <p class="mt-2.5 leading-relaxed text-ink-muted">{{ t('login.intro') }}</p>

        <p v-if="!cloudEnabled" class="mt-6 text-ink-muted">{{ t('login.unavailable') }}</p>

        <template v-else>
          <form class="mt-6 flex flex-col gap-4" @submit.prevent="sendLink">
            <div class="flex flex-col gap-1.5">
              <label for="login-email" :class="fieldLabelClass">{{ t('login.email') }}</label>
              <input
                id="login-email"
                v-model="email"
                type="email"
                required
                autocomplete="email"
                :class="[inputClass, 'min-h-13']"
              />
            </div>
            <button
              type="submit"
              :class="[primaryButtonClass, 'min-h-13 w-full text-base disabled:cursor-wait']"
              :disabled="state === 'sending' || waitSeconds > 0"
              :aria-busy="state === 'sending'"
            >
              <svg v-bind="iconAttrs" class="size-4.5">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path :d="envelopePath" />
              </svg>
              {{
                state === 'sending'
                  ? t('signInLink.sending')
                  : waitSeconds > 0
                    ? t('signInLink.wait', { s: waitSeconds })
                    : t('login.sendLink')
              }}
            </button>
            <p class="flex items-center gap-2 text-sm text-ink-muted">
              <svg v-bind="iconAttrs" class="size-4 flex-none">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0" />
              </svg>
              {{ t('login.noPassword') }}
            </p>
          </form>

          <button
            v-if="googleSignInEnabled"
            type="button"
            :class="[secondaryButtonClass, 'mt-4 min-h-13 w-full text-base']"
            @click="useGoogle"
          >
            {{ t('login.google') }}
          </button>

          <p
            v-if="state === 'error' || state === 'sendError'"
            class="mt-3 text-sm font-medium text-danger"
            role="alert"
          >
            {{ state === 'error' ? t('login.error') : t('signInLink.error', { s: RESEND_WAIT_S }) }}
          </p>
        </template>
      </template>
    </section>

    <aside
      class="relative flex min-w-0 flex-[1_1_20rem] flex-col gap-6 overflow-hidden rounded-card bg-ink p-6 text-paper sm:p-10"
    >
      <svg
        viewBox="0 0 24 24"
        class="absolute -right-12 -bottom-12 size-55 fill-brand opacity-25"
        aria-hidden="true"
      >
        <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" />
      </svg>
      <h2 class="relative font-display text-[22px] font-bold">{{ t('login.benefitsTitle') }}</h2>
      <ul class="relative flex max-w-75 flex-col gap-4.5 leading-snug">
        <li v-for="benefit in benefits" :key="benefit.key" class="flex gap-3">
          <svg v-bind="iconAttrs" class="size-5.5 flex-none text-[#ffb4a3]">
            <path v-for="path in benefit.paths" :key="path" :d="path" />
          </svg>
          {{ t(`login.${benefit.key}`) }}
        </li>
      </ul>
      <p class="relative mt-auto max-w-70 pb-16 text-sm text-line-strong sm:pb-0">
        {{ t('login.withoutAccount') }}
      </p>
    </aside>
  </div>
</template>

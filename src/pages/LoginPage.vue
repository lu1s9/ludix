<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { cloudEnabled, googleSignInEnabled } from '@/cloud/client'
import AppLogo from '@/components/AppLogo.vue'
import {
  fieldLabelClass,
  iconAttrs,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '@/components/editorStyles'
import { createCountdown } from '@/composables/useCountdown'
import { isNativeApp, publicOrigin } from '@/core/platform'
import { signInWithEmail, signInWithGoogle, user, verifyEmailCode } from '@/session'

const { t } = useI18n()
const router = useRouter()

const email = ref('')
const code = ref('')
const state = ref<'idle' | 'sending' | 'sent' | 'verifying' | 'error' | 'sendError'>('idle')
const codeError = ref(false)

/** The service takes one request per minute: a failed or repeated one waits this long. */
const RESEND_WAIT_S = 60
const { seconds: waitSeconds, start: startWait } = createCountdown()

/** Where the sign-in link brings the person back to. */
const returnTo = `${publicOrigin()}/activities`
/** Google blocks OAuth inside Android WebViews; mobile app users sign in with the email OTP code. */
const showGoogleSignIn = googleSignInEnabled && !isNativeApp()

const normalizedCode = computed(() => code.value.replace(/\D/g, '').slice(0, 10))
const sentView = computed(() => state.value === 'sent' || state.value === 'verifying')

async function sendLink() {
  if (state.value === 'sending' || waitSeconds.value > 0) return
  const wasSent = sentView.value
  codeError.value = false
  state.value = 'sending'
  try {
    await signInWithEmail(email.value.trim(), returnTo)
    code.value = ''
    state.value = 'sent'
    startWait(RESEND_WAIT_S)
  } catch {
    // The email written stays in the field; the button shows the wait.
    state.value = wasSent ? 'sent' : 'sendError'
    startWait(RESEND_WAIT_S)
  }
}

async function submitCode() {
  if (state.value === 'verifying' || normalizedCode.value.length < 6) return
  codeError.value = false
  state.value = 'verifying'
  try {
    await verifyEmailCode(email.value.trim(), normalizedCode.value)
  } catch {
    codeError.value = true
    state.value = 'sent'
  }
}

function changeEmail() {
  code.value = ''
  codeError.value = false
  state.value = 'idle'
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
      <div v-if="cloudEnabled && sentView" role="status">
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

        <form class="mt-5 flex flex-col gap-3.5" @submit.prevent="submitCode">
          <div class="flex flex-col gap-1.5">
            <label for="login-code" :class="fieldLabelClass">{{ t('login.codeLabel') }}</label>
            <input
              id="login-code"
              v-model="code"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="16"
              placeholder="••••••••"
              :class="[inputClass, 'min-h-13 text-center font-mono text-2xl tracking-[0.25em]']"
              @input="codeError = false"
            />
          </div>
          <button
            type="submit"
            :class="[primaryButtonClass, 'min-h-13 w-full text-base disabled:cursor-not-allowed']"
            :disabled="state === 'verifying' || normalizedCode.length < 6"
            :aria-busy="state === 'verifying'"
          >
            {{ state === 'verifying' ? t('login.verifying') : t('login.verifyCode') }}
          </button>
          <p v-if="codeError" class="text-sm font-medium text-danger" role="alert">
            {{ t('login.codeInvalid') }}
          </p>
        </form>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <button
            type="button"
            class="cursor-pointer font-medium text-ink underline underline-offset-4 disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline"
            :disabled="waitSeconds > 0"
            @click="sendLink"
          >
            {{ waitSeconds > 0 ? t('signInLink.wait', { s: waitSeconds }) : t('login.resendCode') }}
          </button>
          <button
            type="button"
            class="cursor-pointer text-ink-muted underline underline-offset-4 hover:text-ink"
            @click="changeEmail"
          >
            {{ t('login.changeEmail') }}
          </button>
        </div>

        <ol class="mt-5 list-decimal space-y-2 rounded-row bg-paper py-4 pr-4.5 pl-9 text-[15px]">
          <li>{{ t('login.sentStep1') }}</li>
          <li>{{ t('login.sentStep2') }}</li>
          <li>{{ t('login.sentStep3') }}</li>
        </ol>
      </div>

      <template v-else>
        <div class="flex items-center gap-3">
          <AppLogo :size="36" />
          <h1 class="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {{ t('login.title') }}
          </h1>
        </div>
        <p class="mt-3 leading-relaxed text-ink-muted">{{ t('login.intro') }}</p>

        <p v-if="!cloudEnabled" class="mt-6 text-ink-muted">{{ t('login.unavailable') }}</p>

        <template v-else>
          <div v-if="showGoogleSignIn" class="mt-6 flex flex-col gap-5">
            <button
              type="button"
              :class="[secondaryButtonClass, 'min-h-13 w-full gap-3 text-base font-semibold']"
              @click="useGoogle"
            >
              <svg class="size-5 flex-none" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.39 14.33a7.2 7.2 0 0 1 0-4.66v-3.1H1.4a12 12 0 0 0 0 10.86l3.99-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.4 6.57l3.99 3.1A7.16 7.16 0 0 1 12 4.75z"
                />
              </svg>
              {{ t('login.google') }}
            </button>
            <div
              class="flex items-center gap-3 text-xs font-medium tracking-wide text-ink-muted uppercase"
            >
              <span class="h-px flex-1 bg-line" aria-hidden="true" />
              <span>{{ t('login.orEmail') }}</span>
              <span class="h-px flex-1 bg-line" aria-hidden="true" />
            </div>
          </div>

          <form
            class="flex flex-col gap-4"
            :class="showGoogleSignIn ? 'mt-5' : 'mt-6'"
            @submit.prevent="sendLink"
          >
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
      <span class="pointer-events-none absolute -right-6 -bottom-6 opacity-15" aria-hidden="true">
        <AppLogo :size="176" variant="mono" class="text-brand-bright" />
      </span>
      <h2 class="relative font-display text-[22px] font-bold">{{ t('login.benefitsTitle') }}</h2>
      <ul class="relative flex max-w-75 flex-col gap-4.5 leading-snug">
        <li v-for="benefit in benefits" :key="benefit.key" class="flex gap-3">
          <svg v-bind="iconAttrs" class="size-5.5 flex-none text-[#6ee7b7]">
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

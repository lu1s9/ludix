<script setup lang="ts">
// Draws the short notices of the app: bottom centre on phones, bottom left
// on wider screens. Successes go away alone and are read politely; errors
// stay until closed or retried and interrupt the screen reader.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { toasts } from '@/composables/useToasts'
import { iconAttrs } from './editorStyles'

const { t } = useI18n()

const successes = computed(() => toasts.items.value.filter((item) => item.kind === 'success'))
const errors = computed(() => toasts.items.value.filter((item) => item.kind === 'error'))

const toastClass =
  'pointer-events-auto flex items-center gap-2.5 rounded-row bg-ink py-1.5 pr-1.5 pl-4 text-[15px] font-medium text-white shadow-[0_12px_28px_-12px_rgba(28,27,31,0.55)]'
const toastButtonClass =
  'inline-flex min-h-11 min-w-11 flex-none cursor-pointer items-center justify-center rounded-btn px-3 text-sm font-semibold text-white hover:bg-white/15 focus-visible:outline-white'
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:right-auto sm:left-6 sm:max-w-md sm:items-start print:hidden"
  >
    <!-- The polite region is always there: a region added together with its text is often not read. -->
    <div role="status" class="flex flex-col items-center gap-2 sm:items-start">
      <p v-for="item in successes" :key="item.id" :class="[toastClass, 'min-h-14 pr-4']">
        <svg v-bind="iconAttrs" stroke-width="3" class="size-4 flex-none">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        {{ item.message }}
      </p>
    </div>
    <div v-for="item in errors" :key="item.id" role="alert" :class="toastClass">
      <svg v-bind="iconAttrs" stroke-width="2.4" class="size-4.5 flex-none">
        <path d="M12 7v6M12 16.5v.5" />
        <circle cx="12" cy="12" r="9" />
      </svg>
      <span class="flex-1 py-2">{{ item.message }}</span>
      <button
        v-if="item.retry"
        type="button"
        :class="[toastButtonClass, 'underline underline-offset-4']"
        @click="item.retry()"
      >
        {{ t('request.retry') }}
      </button>
      <button
        type="button"
        :class="toastButtonClass"
        :aria-label="t('toast.close')"
        @click="toasts.dismiss(item.id)"
      >
        <svg v-bind="iconAttrs" stroke-width="2.4" class="size-4.5">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  </div>
</template>

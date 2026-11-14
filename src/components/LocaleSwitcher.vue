<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { LANGUAGES, LOCALES } from '@/core/types'
import { setLocale } from '@/i18n'

const { locale, t } = useI18n()
</script>

<template>
  <div role="group" :aria-label="t('app.language')" class="flex gap-1">
    <button
      v-for="option in LOCALES"
      :key="option"
      type="button"
      :aria-pressed="locale === option"
      :title="LANGUAGES[option]"
      :lang="option"
      class="rounded-md px-3 py-1.5 text-sm font-medium uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      :class="locale === option ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
      @click="setLocale(option)"
    >
      {{ option }}
    </button>
  </div>
</template>

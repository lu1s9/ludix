<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { LANGUAGES, LOCALES } from '@/core/types'
import { setLocale } from '@/i18n'

const { locale, t } = useI18n()
</script>

<template>
  <!-- A segmented control: the tray plus a button make a 44 px touch target. -->
  <div role="group" :aria-label="t('app.language')" class="flex rounded-btn bg-sand p-[3px]">
    <button
      v-for="option in LOCALES"
      :key="option"
      type="button"
      :aria-pressed="locale === option"
      :title="LANGUAGES[option]"
      :lang="option"
      class="min-h-[38px] min-w-11 cursor-pointer rounded-cell px-3 text-sm font-semibold uppercase"
      :class="locale === option ? 'bg-white text-ink' : 'text-ink-muted hover:text-ink'"
      @click="setLocale(option)"
    >
      {{ option }}
    </button>
  </div>
</template>

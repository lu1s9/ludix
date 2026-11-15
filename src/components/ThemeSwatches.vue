<script setup lang="ts">
// The theme of the activity, chosen from colour swatches. The chosen one is
// marked with a check and a frame, and its name is written in the legend.
import { useI18n } from 'vue-i18n'
import { THEME_IDS, type ThemeId } from '@/core/types'
import { fieldLabelClass, iconAttrs } from './editorStyles'

const theme = defineModel<ThemeId>({ required: true })
const { t } = useI18n()

/** Accent, background and text-on-accent of each theme, as in PlayerShell.vue. */
const SWATCHES: Record<ThemeId, { accent: string; surface: string; onAccent: string }> = {
  default: { accent: '#4f46e5', surface: '#ffffff', onAccent: '#ffffff' },
  ocean: { accent: '#0369a1', surface: '#ffffff', onAccent: '#ffffff' },
  forest: { accent: '#3f6212', surface: '#ffffff', onAccent: '#ffffff' },
  sunset: { accent: '#c2410c', surface: '#ffffff', onAccent: '#ffffff' },
  night: { accent: '#a5b4fc', surface: '#0f172a', onAccent: '#0f172a' },
}
</script>

<template>
  <fieldset>
    <legend :class="fieldLabelClass">
      {{ t('editor.theme') }}: <span class="text-ink">{{ t(`themes.${theme}`) }}</span>
    </legend>
    <div class="mt-1 flex flex-wrap gap-1">
      <button
        v-for="id in THEME_IDS"
        :key="id"
        type="button"
        class="flex size-11 cursor-pointer items-center justify-center rounded-btn border-2 hover:bg-sand"
        :class="theme === id ? 'border-ink bg-sand' : 'border-transparent'"
        :aria-label="t(`themes.${id}`)"
        :aria-pressed="theme === id"
        :title="t(`themes.${id}`)"
        @click="theme = id"
      >
        <span
          class="flex size-8 items-center justify-center rounded-full border-4 outline outline-line-strong"
          :style="{
            background: SWATCHES[id].accent,
            borderColor: SWATCHES[id].surface,
            color: SWATCHES[id].onAccent,
          }"
        >
          <svg v-if="theme === id" v-bind="iconAttrs" stroke-width="3.5" class="size-3.5">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </button>
    </div>
  </fieldset>
</template>

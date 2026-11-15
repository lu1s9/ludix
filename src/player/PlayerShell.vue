<script setup lang="ts">
// Frame shared by every activity type: title, instructions, the language
// switch of bilingual activities and the type's own player.
// Follows the player rules: props only, nothing from the app.
import { computed, ref, watch, type Component } from 'vue'
import { resolveText } from '@/core/activity'
import { LANGUAGES, LOCALES, type Activity, type Locale } from '@/core/types'
import { playerStrings } from './strings'

const props = defineProps<{
  activity: Activity
  /** Language to start in. A bilingual activity lets the player switch. */
  locale: Locale
  /** The Player component for this activity's type. */
  player: Component
}>()

const languages = computed(() => LOCALES.filter((item) => props.activity.locales.includes(item)))
const chosen = ref(props.locale)
watch(
  () => props.locale,
  (next) => (chosen.value = next),
)
/** Never a language the activity does not have. */
const current = computed(() =>
  languages.value.includes(chosen.value) ? chosen.value : (languages.value[0] ?? props.locale),
)
const strings = computed(() => playerStrings[current.value])
</script>

<template>
  <article class="player-shell" :lang="current" :data-theme="activity.theme">
    <div
      v-if="languages.length > 1"
      class="player-languages"
      role="group"
      :aria-label="strings.language"
    >
      <button
        v-for="language in languages"
        :key="language"
        type="button"
        class="player-language"
        :class="{ 'is-current': language === current }"
        :aria-pressed="language === current"
        :lang="language"
        @click="chosen = language"
      >
        {{ LANGUAGES[language] }}
      </button>
    </div>
    <h1 v-if="resolveText(activity.title, current)" class="player-title">
      {{ resolveText(activity.title, current) }}
    </h1>
    <p
      v-if="activity.instructions && resolveText(activity.instructions, current)"
      class="player-instructions"
    >
      {{ resolveText(activity.instructions, current) }}
    </p>
    <component :is="player" :activity="activity" :locale="current" :strings="strings" />
  </article>
</template>

<style scoped>
.player-shell {
  --player-accent: #4f46e5;
  --player-text: #0f172a;
  --player-muted: #475569;
  --player-border: #cbd5e1;
  --player-surface: #ffffff;
  --player-correct: #15803d;
  --player-correct-bg: #dcfce7;
  --player-wrong: #b91c1c;
  --player-wrong-bg: #fee2e2;
  /* Text on top of the correct and wrong backgrounds. */
  --player-correct-text: #14532d;
  --player-wrong-text: #7f1d1d;
  /* Text on top of the accent colour, a subtle fill, and a tint of the accent. */
  --player-on-accent: #ffffff;
  --player-soft: #f1f5f9;
  --player-accent-soft: #e0e7ff;

  box-sizing: border-box;
  max-width: 40rem;
  margin: 0 auto;
  padding: 1.5rem;
  color: var(--player-text);
  background: var(--player-surface);
  /* Rounded where the system has it (Apple); the system font elsewhere. */
  font-family:
    ui-rounded,
    'SF Pro Rounded',
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    sans-serif;
  line-height: 1.5;
}

/* Themes only change the variables; no player has colours of its own. */
.player-shell[data-theme='ocean'] {
  --player-accent: #0369a1;
  --player-accent-soft: #e0f2fe;
}

.player-shell[data-theme='forest'] {
  --player-accent: #3f6212;
  --player-accent-soft: #ecfccb;
}

.player-shell[data-theme='sunset'] {
  --player-accent: #c2410c;
  --player-accent-soft: #ffedd5;
}

.player-shell[data-theme='night'] {
  --player-accent: #a5b4fc;
  --player-text: #f1f5f9;
  --player-muted: #cbd5e1;
  --player-border: #64748b;
  --player-surface: #0f172a;
  --player-correct: #86efac;
  --player-correct-bg: #14532d;
  --player-wrong: #fca5a5;
  --player-wrong-bg: #7f1d1d;
  --player-correct-text: #dcfce7;
  --player-wrong-text: #fee2e2;
  --player-on-accent: #0f172a;
  --player-soft: #1e293b;
  --player-accent-soft: #3730a3;
}

.player-languages {
  display: flex;
  justify-content: flex-end;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}

.player-language {
  padding: 0.25rem 0.625rem;
  border: 2px solid var(--player-border);
  border-radius: 999px;
  color: inherit;
  background: transparent;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.player-language.is-current {
  border-color: var(--player-accent);
  color: var(--player-on-accent);
  background: var(--player-accent);
}

.player-language:focus-visible {
  outline: 2px solid var(--player-accent);
  outline-offset: 2px;
}

.player-title {
  margin: 0 0 0.5rem;
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.25;
}

.player-instructions {
  margin: 0 0 1.25rem;
  color: var(--player-muted);
  white-space: pre-line;
}
</style>

<!-- Shared by every activity player. Unscoped on purpose: the "ap-" prefix keeps them apart. -->
<style>
.ap-hint {
  margin: 0 0 0.75rem;
  color: var(--player-muted);
  font-size: 0.875rem;
}

.ap-image {
  display: block;
  max-width: 100%;
  max-height: 18rem;
  margin: 0 0 0.75rem;
  border-radius: 0.5rem;
}

.ap-feedback {
  min-height: 1.5rem;
  margin: 0.75rem 0;
  font-weight: 600;
}

.ap-feedback.is-correct {
  color: var(--player-correct);
}

.ap-feedback.is-wrong {
  color: var(--player-wrong);
}

.ap-score {
  margin: 0 0 1rem;
  font-size: 1.25rem;
  font-weight: 700;
}

.ap-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
}

.ap-button {
  padding: 0.625rem 1.25rem;
  border: 2px solid var(--player-accent);
  border-radius: 0.5rem;
  color: var(--player-on-accent);
  background: var(--player-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.ap-button.is-secondary {
  color: var(--player-accent);
  background: transparent;
}

.ap-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ap-button:focus-visible {
  outline: 2px solid var(--player-accent);
  outline-offset: 2px;
}
</style>

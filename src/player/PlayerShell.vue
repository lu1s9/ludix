<script setup lang="ts">
// Frame shared by every activity type: title, instructions and the type's
// own player. Follows the player rules: props only, nothing from the app.
import type { Component } from 'vue'
import type { Activity, Locale } from '@/core/types'
import { playerStrings } from './strings'

defineProps<{
  activity: Activity
  locale: Locale
  /** The Player component for this activity's type. */
  player: Component
}>()
</script>

<template>
  <article class="player-shell" :lang="locale">
    <h1 v-if="activity.title" class="player-title">{{ activity.title }}</h1>
    <p v-if="activity.instructions" class="player-instructions">{{ activity.instructions }}</p>
    <component
      :is="player"
      :activity="activity"
      :locale="locale"
      :strings="playerStrings[locale]"
    />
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

  box-sizing: border-box;
  max-width: 40rem;
  margin: 0 auto;
  padding: 1.5rem;
  color: var(--player-text);
  background: var(--player-surface);
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    sans-serif;
  line-height: 1.5;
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

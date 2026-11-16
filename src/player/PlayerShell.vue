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
  /* Dark enough to tell a block from the page (3:1), also on the soft fill. */
  --player-border: #7c8ba1;
  --player-surface: #ffffff;
  --player-correct: #15803d;
  --player-correct-bg: #dcfce7;
  --player-wrong: #b91c1c;
  --player-wrong-bg: #fee2e2;
  /* Text on top of the correct and wrong backgrounds. */
  --player-correct-text: #14532d;
  --player-wrong-text: #7f1d1d;
  /* Icons on top of the solid correct and wrong colours. */
  --player-on-correct: #ffffff;
  --player-on-wrong: #ffffff;
  /* Text on top of the accent colour, a subtle fill, and a tint of the accent. */
  --player-on-accent: #ffffff;
  --player-soft: #f1f5f9;
  --player-accent-soft: #e0e7ff;

  box-sizing: border-box;
  max-width: 40rem;
  margin: 0 auto;
  padding: 1.5rem 1.25rem;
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

/* Night has its own greens and reds: the light ones are unreadable on dark. */
.player-shell[data-theme='night'] {
  --player-accent: #a5b4fc;
  --player-text: #e2e8f0;
  --player-muted: #94a3b8;
  --player-border: #64748b;
  --player-surface: #0f172a;
  --player-correct: #4ade80;
  --player-correct-bg: #052e16;
  --player-wrong: #f87171;
  --player-wrong-bg: #450a0a;
  --player-correct-text: #bbf7d0;
  --player-wrong-text: #fecaca;
  --player-on-correct: #052e16;
  --player-on-wrong: #450a0a;
  --player-on-accent: #0f172a;
  --player-soft: #1e293b;
  --player-accent-soft: #1e293b;
}

.player-languages {
  display: flex;
  width: fit-content;
  margin: 0 0 1rem auto;
  padding: 4px;
  border-radius: 12px;
  background: var(--player-soft);
}

.player-language {
  min-width: 56px;
  min-height: 56px;
  padding: 0.5rem 0.875rem;
  border: 0;
  border-radius: 9px;
  color: var(--player-muted);
  background: transparent;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 800;
  cursor: pointer;
}

.player-language.is-current {
  color: var(--player-on-accent);
  background: var(--player-accent);
}

.player-title {
  margin: 0 0 1.125rem;
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.player-instructions {
  margin: 0 0 1.125rem;
  color: var(--player-muted);
  font-size: 0.9375rem;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.player-title + .player-instructions {
  margin-top: -0.875rem;
}
</style>

<!--
  The "Bloques" style, shared by every activity player. Unscoped on purpose:
  the "ap-" prefix keeps these classes apart. Nothing here moves: no
  transitions and no animations.
-->
<style>
.player-shell :focus-visible {
  outline: 3px solid var(--player-accent);
  outline-offset: 3px;
}

.ap-hint {
  margin: 0 0 0.75rem;
  color: var(--player-muted);
  font-size: 0.875rem;
  font-weight: 700;
}

/* For text that only a screen reader needs. */
.ap-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Stroke icons (check, cross…): the markup only brings the path. */
.ap-icon {
  flex: none;
  width: 1.25em;
  height: 1.25em;
  fill: none;
  stroke: currentColor;
  stroke-width: 3.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ap-image {
  display: block;
  max-width: 100%;
  max-height: 18rem;
  margin: 0 0 0.75rem;
  border-radius: 18px;
}

/* The block: what everything you can press is made of. */
.ap-block {
  /* Colour of the edge; the states below change it. */
  --ap-edge: var(--player-border);

  display: flex;
  align-items: center;
  gap: 12px;
  box-sizing: border-box;
  min-height: 56px;
  margin: 0;
  padding: 10px 14px;
  border: 2px solid var(--ap-edge);
  border-bottom-width: 5px;
  border-radius: 16px;
  color: var(--player-text);
  background: var(--player-surface);
  font: inherit;
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}

/* Selected: a 3 px edge (the 2 px border plus 1 px inside, so nothing shifts). */
.ap-block.is-selected,
.ap-block[aria-pressed='true'] {
  --ap-edge: var(--player-accent);

  background: var(--player-accent-soft);
  box-shadow: inset 0 0 0 1px var(--ap-edge);
}

.ap-block.is-correct {
  --ap-edge: var(--player-correct);

  color: var(--player-correct-text);
  background: var(--player-correct-bg);
  cursor: default;
}

.ap-block.is-wrong {
  --ap-edge: var(--player-wrong);

  color: var(--player-wrong-text);
  background: var(--player-wrong-bg);
  cursor: default;
}

.ap-block.is-locked {
  opacity: 0.6;
  cursor: default;
}

.ap-block:disabled {
  cursor: default;
}

/* The square at the start of a block: a letter, or the check or cross. */
.ap-badge {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  color: var(--player-text);
  background: var(--player-soft);
  font-size: 1rem;
  font-weight: 800;
}

.ap-badge.is-round {
  width: 44px;
  height: 44px;
  border-radius: 999px;
}

.ap-block.is-selected > .ap-badge,
.ap-block[aria-pressed='true'] > .ap-badge {
  color: var(--player-on-accent);
  background: var(--player-accent);
}

.ap-block.is-correct > .ap-badge {
  color: var(--player-on-correct);
  background: var(--player-correct);
}

.ap-block.is-wrong > .ap-badge {
  color: var(--player-on-wrong);
  background: var(--player-wrong);
}

/* The words that go with the colour: "Correct", "Your answer". */
.ap-tag {
  flex: none;
  font-size: 0.8125rem;
  font-weight: 800;
}

/* "2 of 5" as segments: right, wrong, current and still to come. */
.ap-progress {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 6px;
  margin: 0 0 1rem;
}

.ap-progress > span {
  height: 10px;
  border-radius: 5px;
  background: var(--player-soft);
}

.ap-progress > .is-correct {
  background: var(--player-correct);
}

.ap-progress > .is-wrong {
  background: var(--player-wrong);
}

.ap-progress > .is-current {
  background: var(--player-accent);
}

.ap-counters {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  margin: 0.75rem 0;
  color: var(--player-muted);
  font-size: 0.9375rem;
  font-weight: 700;
}

.ap-counters > * {
  margin: 0;
}

/* The live region of the result message; the card inside comes and goes. */
.ap-feedback {
  margin: 0.75rem 0;
}

.ap-feedback-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 16px;
  color: var(--player-text);
  background: var(--player-accent-soft);
}

.ap-feedback-card.is-correct {
  color: var(--player-correct-text);
  background: var(--player-correct-bg);
}

.ap-feedback-card.is-wrong {
  color: var(--player-wrong-text);
  background: var(--player-wrong-bg);
}

.ap-feedback-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  color: var(--player-on-accent);
  background: var(--player-accent);
}

.is-correct > .ap-feedback-icon {
  color: var(--player-on-correct);
  background: var(--player-correct);
}

.is-wrong > .ap-feedback-icon {
  color: var(--player-on-wrong);
  background: var(--player-wrong);
}

.ap-feedback-title {
  display: block;
  font-size: 1.125rem;
  font-weight: 800;
  line-height: 1.3;
}

.ap-feedback-sub {
  display: block;
  font-size: 0.875rem;
}

.ap-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 1rem;
}

.ap-actions > .ap-hint {
  margin: 0;
  text-align: center;
}

/* The main button: full width, with a darker bottom edge. */
.ap-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  min-height: 58px;
  margin: 0;
  padding: 0.5rem 1rem;
  border: 0;
  border-bottom: 5px solid rgb(0 0 0 / 0.3);
  border-radius: 16px;
  color: var(--player-on-accent);
  background: var(--player-accent);
  font: inherit;
  font-size: 1.1875rem;
  font-weight: 800;
  cursor: pointer;
}

.ap-button:disabled {
  border-bottom-color: var(--player-border);
  color: var(--player-muted);
  background: var(--player-soft);
  cursor: not-allowed;
}

/* The end of the game: medal, title, score and a still confetti. */
.ap-final {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  padding: 1.5rem 0 0.25rem;
  overflow: hidden;
  text-align: center;
}

.ap-final > * {
  position: relative;
  margin: 0;
}

.ap-confetti {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.ap-confetti > i {
  position: absolute;
  width: 14px;
  height: 14px;
  border-radius: 3px;
  background: var(--player-accent);
}

.ap-confetti > :nth-child(1) {
  top: 16%;
  left: 9%;
  transform: rotate(20deg);
}

.ap-confetti > :nth-child(2) {
  top: 9%;
  left: 82%;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: #f59e0b;
}

.ap-confetti > :nth-child(3) {
  top: 40%;
  left: 86%;
  width: 16px;
  height: 6px;
  background: #e8553d;
  transform: rotate(-30deg);
}

.ap-confetti > :nth-child(4) {
  top: 50%;
  left: 3%;
  width: 16px;
  height: 6px;
  background: var(--player-correct);
  transform: rotate(40deg);
}

.ap-confetti > :nth-child(5) {
  top: 58%;
  left: 92%;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  transform: rotate(45deg);
}

.ap-confetti > :nth-child(6) {
  top: 33%;
  left: 5%;
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: #f59e0b;
}

.ap-confetti > :nth-child(7) {
  top: 2%;
  left: 46%;
  width: 14px;
  height: 5px;
  background: var(--player-correct);
  transform: rotate(-15deg);
}

/* A disc in the accent colour on a wider tinted one, with a star on top. */
.ap-medal {
  --ap-medal: 148px;

  flex: none;
  display: grid;
  place-items: center;
  width: var(--ap-medal);
  height: var(--ap-medal);
  border-radius: 999px;
  color: var(--player-on-accent);
  background: var(--player-accent-soft);
}

.ap-medal::before {
  content: '';
  grid-area: 1 / 1;
  box-sizing: border-box;
  width: 73%;
  height: 73%;
  border-bottom: 7px solid rgb(0 0 0 / 0.3);
  border-radius: 999px;
  background: var(--player-accent);
}

.ap-medal > svg {
  position: relative;
  grid-area: 1 / 1;
  width: 39%;
  height: 39%;
  margin-bottom: 7px;
  fill: currentColor;
}

.ap-final-title {
  font-size: 2.375rem;
  font-weight: 900;
  line-height: 1.1;
  letter-spacing: -0.01em;
}

.ap-score {
  margin: 0;
  color: var(--player-accent);
  font-size: 1.375rem;
  font-weight: 800;
}

/* One small block per question: right or wrong. */
.ap-final-marks {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  padding: 0;
  list-style: none;
}

.ap-final-marks > li {
  position: relative;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  width: 48px;
  height: 48px;
  border: 2px solid;
  border-bottom-width: 4px;
  border-radius: 12px;
}

.ap-final-marks > .is-correct {
  border-color: var(--player-correct);
  color: var(--player-correct);
  background: var(--player-correct-bg);
}

.ap-final-marks > .is-wrong {
  border-color: var(--player-wrong);
  color: var(--player-wrong);
  background: var(--player-wrong-bg);
}

/* The smaller one, under a board that stays in view once it is solved. */
.ap-final.is-compact {
  gap: 10px;
  padding-top: 1rem;
}

.ap-final.is-compact .ap-medal {
  --ap-medal: 96px;
}

.ap-final.is-compact .ap-medal::before {
  border-bottom-width: 5px;
}

.ap-final.is-compact .ap-medal > svg {
  margin-bottom: 5px;
}

.ap-final.is-compact .ap-final-title {
  font-size: 1.75rem;
}
</style>

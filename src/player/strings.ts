import type { Locale } from '@/core/types'

// Player texts live here, not in vue-i18n: the player must also run inside
// exported HTML files, where the app and its dependencies do not exist.

export interface PlayerStrings {
  check: string
  next: string
  finish: string
  retry: string
  correct: string
  incorrect: string
  empty: string
  chooseOne: string
  chooseMany: string
  progress(current: number, total: number): string
  score(correct: number, total: number): string
}

export const playerStrings: Record<Locale, PlayerStrings> = {
  es: {
    check: 'Comprobar',
    next: 'Siguiente',
    finish: 'Ver resultado',
    retry: 'Volver a jugar',
    correct: '¡Correcto!',
    incorrect: 'Incorrecto',
    empty: 'Esta actividad todavía no tiene preguntas.',
    chooseOne: 'Elige una opción.',
    chooseMany: 'Elige todas las opciones correctas.',
    progress: (current, total) => `Pregunta ${current} de ${total}`,
    score: (correct, total) => `Acertaste ${correct} de ${total}`,
  },
  en: {
    check: 'Check',
    next: 'Next',
    finish: 'See result',
    retry: 'Play again',
    correct: 'Correct!',
    incorrect: 'Incorrect',
    empty: 'This activity has no questions yet.',
    chooseOne: 'Choose one option.',
    chooseMany: 'Choose all the correct options.',
    progress: (current, total) => `Question ${current} of ${total}`,
    score: (correct, total) => `You got ${correct} out of ${total}`,
  },
}

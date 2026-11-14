import type { Locale } from '@/core/types'

// Player texts live here, not in vue-i18n: the player must also run inside
// exported HTML files, where the app and its dependencies do not exist.

export interface PlayerStrings {
  /** Name of this language, written in itself. */
  languageName: string
  language: string
  check: string
  next: string
  finish: string
  retry: string
  correct: string
  incorrect: string
  empty: string
  completed: string
  progress(current: number, total: number): string
  score(correct: number, total: number): string
  mistakes(count: number): string
  moves(count: number): string
  // Multiple choice
  chooseOne: string
  chooseMany: string
  // True or false
  trueLabel: string
  falseLabel: string
  // Matching
  matchingHint: string
  // Memory
  memoryHint: string
  hiddenCard(position: number): string
  // Grouping
  groupingHint: string
  pool: string
  // Word search
  wordSearchHint: string
  found(count: number, total: number): string
  // Crossword
  crosswordHint: string
  across: string
  down: string
}

export const playerStrings: Record<Locale, PlayerStrings> = {
  es: {
    languageName: 'Español',
    language: 'Idioma',
    check: 'Comprobar',
    next: 'Siguiente',
    finish: 'Ver resultado',
    retry: 'Volver a jugar',
    correct: '¡Correcto!',
    incorrect: 'Incorrecto',
    empty: 'Esta actividad todavía no tiene contenido.',
    completed: '¡Completado!',
    progress: (current, total) => `${current} de ${total}`,
    score: (correct, total) => `Acertaste ${correct} de ${total}`,
    mistakes: (count) => `Errores: ${count}`,
    moves: (count) => `Movimientos: ${count}`,
    chooseOne: 'Elige una opción.',
    chooseMany: 'Elige todas las opciones correctas.',
    trueLabel: 'Verdadero',
    falseLabel: 'Falso',
    matchingHint: 'Toca un elemento y después su pareja.',
    memoryHint: 'Voltea dos cartas para encontrar las parejas.',
    hiddenCard: (position) => `Carta ${position}, boca abajo`,
    groupingHint: 'Arrastra cada elemento a su grupo, o tócalo y después toca el grupo.',
    pool: 'Por colocar',
    wordSearchHint: 'Arrastra sobre una palabra, o toca su primera y su última letra.',
    found: (count, total) => `Encontradas: ${count} de ${total}`,
    crosswordHint: 'Escribe una letra en cada casilla.',
    across: 'Horizontales',
    down: 'Verticales',
  },
  en: {
    languageName: 'English',
    language: 'Language',
    check: 'Check',
    next: 'Next',
    finish: 'See result',
    retry: 'Play again',
    correct: 'Correct!',
    incorrect: 'Incorrect',
    empty: 'This activity has no content yet.',
    completed: 'Completed!',
    progress: (current, total) => `${current} of ${total}`,
    score: (correct, total) => `You got ${correct} out of ${total}`,
    mistakes: (count) => `Mistakes: ${count}`,
    moves: (count) => `Moves: ${count}`,
    chooseOne: 'Choose one option.',
    chooseMany: 'Choose all the correct options.',
    trueLabel: 'True',
    falseLabel: 'False',
    matchingHint: 'Tap an item, then tap its match.',
    memoryHint: 'Flip two cards to find the pairs.',
    hiddenCard: (position) => `Card ${position}, face down`,
    groupingHint: 'Drag each item to its group, or tap it and then tap the group.',
    pool: 'To place',
    wordSearchHint: 'Drag across a word, or tap its first and last letter.',
    found: (count, total) => `Found: ${count} of ${total}`,
    crosswordHint: 'Type one letter in each square.',
    across: 'Across',
    down: 'Down',
  },
}

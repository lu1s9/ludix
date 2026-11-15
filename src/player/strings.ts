import type { Locale } from '@/core/types'

// Player texts live here, not in vue-i18n: the player must also run inside
// exported HTML files, where the app and its dependencies do not exist.

export interface PlayerStrings {
  language: string
  check: string
  next: string
  finish: string
  retry: string
  correct: string
  incorrect: string
  empty: string
  completed: string
  /** Title of the final screen. */
  finalTitle: string
  /** Encouragement lines under the result message. */
  correctSub: string
  incorrectSub: string
  /** Written on the right answer and on the player's wrong pick. */
  correctAnswer: string
  yourAnswer: string
  progress(current: number, total: number): string
  score(correct: number, total: number): string
  mistakes(count: number): string
  moves(count: number): string
  pairs(count: number, total: number): string
  /** Outcome of one question, for the summary of the final screen. */
  questionResult(position: number, correct: boolean): string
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
  placeHere: string
  placeAll: string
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
    language: 'Idioma',
    check: 'Comprobar',
    next: 'Siguiente',
    finish: 'Ver resultado',
    retry: 'Volver a jugar',
    correct: '¡Correcto!',
    incorrect: 'Incorrecto',
    empty: 'Esta actividad todavía no tiene contenido.',
    completed: '¡Completado!',
    finalTitle: '¡Lo lograste!',
    correctSub: '¡Muy bien, sigue así!',
    incorrectSub: 'La respuesta correcta está marcada.',
    correctAnswer: 'Correcta',
    yourAnswer: 'Tu respuesta',
    progress: (current, total) => `${current} de ${total}`,
    score: (correct, total) => `Acertaste ${correct} de ${total}`,
    mistakes: (count) => `Errores: ${count}`,
    moves: (count) => `Movimientos: ${count}`,
    pairs: (count, total) => `Parejas: ${count} de ${total}`,
    questionResult: (position, correct) =>
      `Pregunta ${position}: ${correct ? 'correcta' : 'incorrecta'}`,
    chooseOne: 'Elige una opción.',
    chooseMany: 'Elige todas las opciones correctas.',
    trueLabel: 'Verdadero',
    falseLabel: 'Falso',
    matchingHint: 'Toca un elemento y después su pareja.',
    memoryHint: 'Voltea dos cartas para encontrar las parejas.',
    hiddenCard: (position) => `Carta ${position}, boca abajo`,
    groupingHint: 'Arrastra cada elemento a su grupo, o tócalo y después toca el grupo.',
    pool: 'Por colocar',
    placeHere: 'Toca para colocar aquí',
    placeAll: 'Coloca todos para comprobar.',
    wordSearchHint: 'Arrastra sobre una palabra, o toca su primera y su última letra.',
    found: (count, total) => `Encontradas: ${count} de ${total}`,
    crosswordHint: 'Escribe una letra en cada casilla.',
    across: 'Horizontales',
    down: 'Verticales',
  },
  en: {
    language: 'Language',
    check: 'Check',
    next: 'Next',
    finish: 'See result',
    retry: 'Play again',
    correct: 'Correct!',
    incorrect: 'Incorrect',
    empty: 'This activity has no content yet.',
    completed: 'Completed!',
    finalTitle: 'You did it!',
    correctSub: 'Great, keep going!',
    incorrectSub: 'The correct answer is marked.',
    correctAnswer: 'Correct',
    yourAnswer: 'Your answer',
    progress: (current, total) => `${current} of ${total}`,
    score: (correct, total) => `You got ${correct} out of ${total}`,
    mistakes: (count) => `Mistakes: ${count}`,
    moves: (count) => `Moves: ${count}`,
    pairs: (count, total) => `Pairs: ${count} of ${total}`,
    questionResult: (position, correct) =>
      `Question ${position}: ${correct ? 'correct' : 'incorrect'}`,
    chooseOne: 'Choose one option.',
    chooseMany: 'Choose all the correct options.',
    trueLabel: 'True',
    falseLabel: 'False',
    matchingHint: 'Tap an item, then tap its match.',
    memoryHint: 'Flip two cards to find the pairs.',
    hiddenCard: (position) => `Card ${position}, face down`,
    groupingHint: 'Drag each item to its group, or tap it and then tap the group.',
    pool: 'To place',
    placeHere: 'Tap to place here',
    placeAll: 'Place them all to check.',
    wordSearchHint: 'Drag across a word, or tap its first and last letter.',
    found: (count, total) => `Found: ${count} of ${total}`,
    crosswordHint: 'Type one letter in each square.',
    across: 'Across',
    down: 'Down',
  },
}

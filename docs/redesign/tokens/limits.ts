// Límites por tipo de actividad. Valores iniciales: ajustarlos según uso real.
// Una sola fuente para editor, importación desde hoja de cálculo y carga masiva.

export type ActivityType =
  | 'multipleChoice' | 'trueFalse' | 'match' | 'memory'
  | 'group' | 'wordSearch' | 'crossword'

export interface Range { min: number; max: number }

export const LIMITS = {
  multipleChoice: { items: { min: 1, max: 30 }, options: { min: 2, max: 6 }, text: { question: 200, option: 80 } },
  trueFalse:      { items: { min: 1, max: 40 }, text: { statement: 160 } },
  match:          { items: { min: 3, max: 8 },  text: { item: 40, pair: 40 } },
  memory:         { items: { min: 2, max: 12 }, text: { card: 24 } },
  group:          { groups: { min: 2, max: 4 }, items: { min: 2, max: 24 }, text: { group: 30, item: 30 } },
  wordSearch:     { wordsBySize: { 8: 8, 10: 10, 12: 12, 14: 15, 16: 18 } as Record<number, number>, minWordLength: 2 },
  crossword:      { items: { min: 3, max: 15 }, text: { answer: 15, clue: 100 } },
} as const

/** Peso máximo total de imágenes por actividad (bytes). Propuesta: medir antes de fijar. */
export const MAX_IMAGES_BYTES = 4 * 1024 * 1024

/** Desde qué fracción el indicador pasa a "cerca del límite". */
export const NEAR_LIMIT_RATIO = 0.8
/** Desde qué fracción se muestra el contador de caracteres. */
export const SHOW_COUNTER_RATIO = 0.9

export type LimitState = 'ok' | 'near' | 'full'

export function limitState(count: number, max: number): LimitState {
  if (count >= max) return 'full'
  if (count >= Math.ceil(max * NEAR_LIMIT_RATIO)) return 'near'
  return 'ok'
}

export function wordSearchMax(size: number): number {
  return LIMITS.wordSearch.wordsBySize[size] ?? 10
}

/** Recorta una lista entrante (importación / carga masiva) al espacio disponible. */
export function fitToLimit<T>(current: number, max: number, incoming: T[]) {
  const room = Math.max(0, max - current)
  return { added: incoming.slice(0, room), skipped: incoming.slice(room) }
}

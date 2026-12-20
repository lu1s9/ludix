// Builds a ready-to-paste prompt for any free AI assistant (ChatGPT, Gemini,
// Claude) so the output pastes straight into Ludix's CSV/TSV importer.
import { LIMITS } from './limits'
import type { ActivityType, Locale } from './types'

export interface AiPromptOptions {
  type: ActivityType
  topic: string
  grade?: string
  count: number
  locale: Locale
}

const DEFAULT_COUNTS: Record<ActivityType, number> = {
  'multiple-choice': 5,
  'true-false': 6,
  matching: 6,
  memory: 6,
  grouping: 9,
  'word-search': 8,
  crossword: 6,
}

export function defaultAiCount(type: ActivityType): number {
  return DEFAULT_COUNTS[type]
}

export function maxAiCount(type: ActivityType): number {
  if (type === 'word-search') return 14
  return LIMITS[type].items.max
}

const FORMAT_ES: Record<ActivityType, { task: string; format: string; example: string }> = {
  'multiple-choice': {
    task: 'preguntas de opción múltiple',
    format:
      'Cada fila debe tener 5 columnas separadas por tabulador (TAB): pregunta, respuesta correcta, opción incorrecta 1, opción incorrecta 2, opción incorrecta 3. Pon siempre la respuesta correcta en la segunda columna.',
    example:
      '¿Cuál es el planeta más grande?\tJúpiter\tMarte\tVenus\tMercurio\n¿Qué gas respiramos principalmente?\tOxígeno\tHelio\tNeón\tArgón',
  },
  'true-false': {
    task: 'afirmaciones de falso o verdadero (mezclando verdaderas y falsas)',
    format:
      'Cada fila debe tener 2 columnas separadas por tabulador (TAB): afirmación y la letra V (si es verdadera) o F (si es falsa).',
    example:
      'La piel es el órgano más grande del cuerpo humano.\tV\nEl Sol gira alrededor de la Tierra.\tF',
  },
  matching: {
    task: 'parejas para relacionar columnas',
    format:
      'Cada fila debe tener 2 columnas separadas por tabulador (TAB): concepto o elemento, y su pareja correspondiente (corta y clara).',
    example: 'Oxígeno\tO\nHierro\tFe',
  },
  memory: {
    task: 'parejas de cartas para un memorama educativo',
    format:
      'Cada fila debe tener 2 columnas separadas por tabulador (TAB): texto corto de la carta 1 y texto corto de la carta 2.',
    example: '1/2\t0.5\n1/4\t0.25',
  },
  grouping: {
    task: 'elementos organizados en 3 categorías claras',
    format:
      'Cada fila debe tener 2 columnas separadas por tabulador (TAB): nombre de la categoría y elemento que pertenece a esa categoría. Repite el nombre exacto de la categoría en cada fila.',
    example: 'Mamíferos\tDelfín\nMamíferos\tJaguar\nAves\tPingüino\nAves\tColibrí',
  },
  'word-search': {
    task: 'palabras para una sopa de letras',
    format:
      'Escribe una palabra por línea, solo letras (sin espacios ni signos), entre 4 y 10 letras cada una.',
    example: 'MARTE\nVENUS\nTIERRA\nSATURNO',
  },
  crossword: {
    task: 'palabras con pista para un crucigrama',
    format:
      'Cada fila debe tener 2 columnas separadas por tabulador (TAB): respuesta (una sola palabra en mayúsculas, sin espacios) y su pista breve y clara. Elige palabras que compartan letras comunes para que se crucen bien.',
    example:
      'JUPITER\tEl planeta más grande del sistema solar\nSATURNO\tPlaneta famoso por sus anillos',
  },
}

const FORMAT_EN: Record<ActivityType, { task: string; format: string; example: string }> = {
  'multiple-choice': {
    task: 'multiple choice questions',
    format:
      'Each row must have 5 tab-separated (TAB) columns: question, correct answer, wrong option 1, wrong option 2, wrong option 3. Always place the correct answer in the second column.',
    example:
      'Which planet is the largest?\tJupiter\tMars\tVenus\tMercury\nWhich gas do humans need to breathe?\tOxygen\tHelium\tNeon\tArgon',
  },
  'true-false': {
    task: 'true or false statements (mixing true and false)',
    format:
      'Each row must have 2 tab-separated (TAB) columns: statement and T (for true) or F (for false).',
    example: 'The skin is the largest organ of the human body.\tT\nThe Sun orbits around Earth.\tF',
  },
  matching: {
    task: 'pairs for a matching activity',
    format:
      'Each row must have 2 tab-separated (TAB) columns: prompt or term, and its short matching answer.',
    example: 'Oxygen\tO\nIron\tFe',
  },
  memory: {
    task: 'card pairs for an educational memory game',
    format:
      'Each row must have 2 tab-separated (TAB) columns: short text for card 1 and short text for card 2.',
    example: '1/2\t0.5\n1/4\t0.25',
  },
  grouping: {
    task: 'items sorted into 3 clear categories',
    format:
      'Each row must have 2 tab-separated (TAB) columns: category name and item belonging to that category. Repeat the exact category name on each row.',
    example: 'Mammals\tDolphin\nMammals\tJaguar\nBirds\tPenguin\nBirds\tOwl',
  },
  'word-search': {
    task: 'words for a word search puzzle',
    format: 'Write one word per line, letters only (no spaces or symbols), 4 to 10 letters each.',
    example: 'MARS\nVENUS\nEARTH\nSATURN',
  },
  crossword: {
    task: 'words and clues for a crossword puzzle',
    format:
      'Each row must have 2 tab-separated (TAB) columns: answer (a single uppercase word with no spaces) and a short, clear clue. Pick words sharing common letters so they intersect cleanly.',
    example: 'JUPITER\tThe largest planet in the solar system\nSATURN\tPlanet famous for its rings',
  },
}

/** Builds a clean prompt whose output can be pasted straight into Ludix. */
export function buildAiPrompt(options: AiPromptOptions): string {
  const count = Math.max(1, Math.min(maxAiCount(options.type), Math.round(options.count)))
  const topic = options.topic.trim()
  const grade = options.grade?.trim()

  if (options.locale === 'en') {
    const spec = FORMAT_EN[options.type]
    const audience = grade ? ` for ${grade}` : ''
    return [
      `Create ${count} ${spec.task} about "${topic}"${audience}, in English.`,
      spec.format,
      'Important rules:',
      '- Reply ONLY with the plain rows inside a single code block, with NO headers, NO numbering and NO extra explanations.',
      '- Keep every text concise and classroom-friendly.',
      '',
      'Format example:',
      spec.example,
    ].join('\n')
  }

  const spec = FORMAT_ES[options.type]
  const audience = grade ? ` para nivel ${grade}` : ''
  return [
    `Crea ${count} ${spec.task} sobre "${topic}"${audience}, en español.`,
    spec.format,
    'Reglas importantes:',
    '- Responde ÚNICAMENTE con las filas en texto plano dentro de un solo bloque de código, SIN encabezados, SIN numeración y SIN explicaciones extra.',
    '- Usa textos claros, breves y adecuados para clase.',
    '',
    'Ejemplo de formato:',
    spec.example,
  ].join('\n')
}

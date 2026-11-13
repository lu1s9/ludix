import type { TrueFalseContent } from '@/core/types'

export type Statement = TrueFalseContent['statements'][number]

export function createStatement(): Statement {
  return { id: crypto.randomUUID(), text: {}, answer: true }
}

export function createDefaultContent(): TrueFalseContent {
  return { statements: [createStatement()], shuffle: false }
}

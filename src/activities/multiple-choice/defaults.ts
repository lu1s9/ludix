import { LIMITS } from '@/core/limits'
import type { MultipleChoiceContent } from '@/core/types'

export type Question = MultipleChoiceContent['questions'][number]
export type Option = Question['options'][number]

export const MIN_OPTIONS = LIMITS['multiple-choice'].options.min

export function createOption(): Option {
  return { id: crypto.randomUUID(), text: {}, correct: false }
}

export function createQuestion(): Question {
  return {
    id: crypto.randomUUID(),
    prompt: {},
    options: Array.from({ length: MIN_OPTIONS }, createOption),
  }
}

export function createDefaultContent(): MultipleChoiceContent {
  return { questions: [createQuestion()], shuffle: false }
}

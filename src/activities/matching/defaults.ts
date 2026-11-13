import type { MatchingContent } from '@/core/types'

export type Pair = MatchingContent['pairs'][number]

export function createPair(): Pair {
  return { id: crypto.randomUUID(), prompt: {}, match: {} }
}

export function createDefaultContent(): MatchingContent {
  return { pairs: [createPair(), createPair()] }
}

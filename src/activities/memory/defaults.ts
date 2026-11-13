import type { MemoryContent } from '@/core/types'

export type Pair = MemoryContent['pairs'][number]

export function createPair(): Pair {
  return { id: crypto.randomUUID(), first: { text: {} }, second: { text: {} } }
}

export function createDefaultContent(): MemoryContent {
  return { pairs: [createPair(), createPair()] }
}

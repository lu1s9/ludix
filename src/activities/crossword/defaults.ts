import type { CrosswordContent } from '@/core/types'

export type Entry = CrosswordContent['entries'][number]

export function createEntry(): Entry {
  return { id: crypto.randomUUID(), answer: {}, clue: {} }
}

export function createDefaultContent(): CrosswordContent {
  return { entries: [createEntry(), createEntry(), createEntry()], layouts: {} }
}

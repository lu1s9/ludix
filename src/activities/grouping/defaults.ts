import type { GroupingContent } from '@/core/types'

export type Group = GroupingContent['groups'][number]
export type Item = Group['items'][number]

export function createItem(): Item {
  return { id: crypto.randomUUID(), text: {} }
}

export function createGroup(): Group {
  return { id: crypto.randomUUID(), name: {}, items: [createItem()] }
}

export function createDefaultContent(): GroupingContent {
  return { groups: [createGroup(), createGroup()] }
}

import type { ActivityType } from '@/core/types'

// Every planned type, in the order they will be built. Labels and
// descriptions live in the i18n files under `activityTypes.<type>`.
// A type becomes usable once it is added to the registry.
export const activityCatalog: { type: ActivityType; icon: string }[] = [
  { type: 'multiple-choice', icon: '☑️' },
  { type: 'true-false', icon: '✅' },
  { type: 'matching', icon: '🔗' },
  { type: 'memory', icon: '🃏' },
  { type: 'grouping', icon: '🗂️' },
  { type: 'word-search', icon: '🔍' },
  { type: 'crossword', icon: '✏️' },
]

export function iconOf(type: ActivityType): string {
  return activityCatalog.find((item) => item.type === type)?.icon ?? ''
}

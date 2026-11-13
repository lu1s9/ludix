import type { ActivityType } from '@/core/types'

export interface ActivityTypeInfo {
  type: ActivityType
  icon: string
  /** False until the type has an editor and a player. */
  available: boolean
}

// Listed in the order the types will be built. Labels and descriptions
// live in the i18n files under `activityTypes.<type>`.
export const activityCatalog: ActivityTypeInfo[] = [
  { type: 'multiple-choice', icon: '☑️', available: false },
  { type: 'true-false', icon: '✅', available: false },
  { type: 'matching', icon: '🔗', available: false },
  { type: 'memory', icon: '🃏', available: false },
  { type: 'grouping', icon: '🗂️', available: false },
  { type: 'word-search', icon: '🔍', available: false },
  { type: 'crossword', icon: '✏️', available: false },
]

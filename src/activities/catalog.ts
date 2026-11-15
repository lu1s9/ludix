import type { ActivityType } from '@/core/types'

// Every planned type, in the order they will be built. Labels and
// descriptions live in the i18n files under `activityTypes.<type>`; icons in
// `core/typeIcons.ts`. A type becomes usable once it is added to the registry.
export const activityCatalog: { type: ActivityType }[] = [
  { type: 'multiple-choice' },
  { type: 'true-false' },
  { type: 'matching' },
  { type: 'memory' },
  { type: 'grouping' },
  { type: 'word-search' },
  { type: 'crossword' },
]

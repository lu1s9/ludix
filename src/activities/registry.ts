import { createDefaultContent as crosswordDefaults } from './crossword/defaults'
import CrosswordEditor from './crossword/Editor.vue'
import CrosswordPlayer from './crossword/Player.vue'
import type { Component } from 'vue'
import type { ActivityType, ContentByType } from '@/core/types'
import { createDefaultContent as matchingDefaults } from './matching/defaults'
import MatchingEditor from './matching/Editor.vue'
import MatchingPlayer from './matching/Player.vue'
import { createDefaultContent as memoryDefaults } from './memory/defaults'
import MemoryEditor from './memory/Editor.vue'
import MemoryPlayer from './memory/Player.vue'
import { createDefaultContent as groupingDefaults } from './grouping/defaults'
import GroupingEditor from './grouping/Editor.vue'
import GroupingPlayer from './grouping/Player.vue'
import { createDefaultContent as multipleChoiceDefaults } from './multiple-choice/defaults'
import MultipleChoiceEditor from './multiple-choice/Editor.vue'
import MultipleChoicePlayer from './multiple-choice/Player.vue'
import { createDefaultContent as trueFalseDefaults } from './true-false/defaults'
import TrueFalseEditor from './true-false/Editor.vue'
import TrueFalsePlayer from './true-false/Player.vue'
import { createDefaultContent as wordSearchDefaults } from './word-search/defaults'
import WordSearchEditor from './word-search/Editor.vue'
import WordSearchPlayer from './word-search/Player.vue'

export interface ActivityDefinition<T extends ActivityType = ActivityType> {
  /** Receives the content as `v-model` and the editing `locale`. */
  Editor: Component
  /** Receives `activity`, `locale` and `strings`. See the player rules in the plan. */
  Player: Component
  createDefaultContent: () => ContentByType[T]
}

// The single place where activity types are wired in. A type missing here
// shows as "coming soon". Adding one = its folder + one entry.
export const registry: { [T in ActivityType]?: ActivityDefinition<T> } = {
  'multiple-choice': {
    Editor: MultipleChoiceEditor,
    Player: MultipleChoicePlayer,
    createDefaultContent: multipleChoiceDefaults,
  },
  'true-false': {
    Editor: TrueFalseEditor,
    Player: TrueFalsePlayer,
    createDefaultContent: trueFalseDefaults,
  },
  matching: {
    Editor: MatchingEditor,
    Player: MatchingPlayer,
    createDefaultContent: matchingDefaults,
  },
  memory: {
    Editor: MemoryEditor,
    Player: MemoryPlayer,
    createDefaultContent: memoryDefaults,
  },
  grouping: {
    Editor: GroupingEditor,
    Player: GroupingPlayer,
    createDefaultContent: groupingDefaults,
  },
  'word-search': {
    Editor: WordSearchEditor,
    Player: WordSearchPlayer,
    createDefaultContent: wordSearchDefaults,
  },
  crossword: {
    Editor: CrosswordEditor,
    Player: CrosswordPlayer,
    createDefaultContent: crosswordDefaults,
  },
}

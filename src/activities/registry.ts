import type { Component } from 'vue'
import type { ActivityType, ContentByType } from '@/core/types'
import { createDefaultContent as multipleChoiceDefaults } from './multiple-choice/defaults'
import MultipleChoiceEditor from './multiple-choice/Editor.vue'
import MultipleChoicePlayer from './multiple-choice/Player.vue'
import { createDefaultContent as trueFalseDefaults } from './true-false/defaults'
import TrueFalseEditor from './true-false/Editor.vue'
import TrueFalsePlayer from './true-false/Player.vue'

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
}

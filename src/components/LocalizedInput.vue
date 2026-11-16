<script setup lang="ts">
// A text field that edits one language of a LocalizedText.
// Extra attributes (id, placeholder, aria-label…) go to the field itself;
// `class` goes to the block around it, which also holds the notes under it.
import { computed, ref, useAttrs, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { resolveText } from '@/core/activity'
import { showsCounter } from '@/core/limits'
import type { Locale, LocalizedText } from '@/core/types'
import {
  fieldNoteClass,
  fieldWarnClass,
  iconAttrs,
  inputClass,
  noticeIconPath,
  titleInputClass,
} from './editorStyles'

defineOptions({ inheritAttrs: false })

const text = defineModel<LocalizedText>({ required: true })
const props = defineProps<{
  locale: Locale
  /** A text area instead of a single line. */
  multiline?: boolean
  /** The large field of the activity title, edited in place. */
  display?: boolean
  /** Most characters the field takes. The counter shows when the text gets close. */
  max?: number
  /** What to say when the field is left empty; nothing is said without it. */
  missing?: string
  /** Extra classes for the field itself. */
  fieldClass?: string
}>()

const { t } = useI18n()
const attrs = useAttrs()
const fieldAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([name]) => name !== 'class')),
)
const noteId = useId()
/** The person has been in the field and left it: only then is "missing" said. */
const visited = ref(false)

const value = computed(() => text.value[props.locale] ?? '')
const nearLimit = computed(
  () => props.max !== undefined && showsCounter(value.value.length, props.max),
)
// A text written in another language is shown when playing, so nothing is missing.
const isMissing = computed(
  () => visited.value && Boolean(props.missing) && !resolveText(text.value, props.locale),
)

const fieldBinding = computed(() => ({
  ...fieldAttrs.value,
  class: [
    props.display ? titleInputClass : inputClass,
    props.fieldClass,
    (nearLimit.value || isMissing.value) && fieldWarnClass,
  ],
  value: value.value,
  maxlength: props.max,
  'aria-describedby': nearLimit.value || isMissing.value ? noteId : undefined,
}))

function update(event: Event) {
  const next = (event.target as HTMLInputElement | HTMLTextAreaElement).value
  text.value = { ...text.value, [props.locale]: next }
}
</script>

<template>
  <div class="min-w-0 flex-1" :class="attrs.class">
    <textarea
      v-if="multiline"
      rows="2"
      v-bind="fieldBinding"
      @input="update"
      @blur="visited = true"
    />
    <input v-else type="text" v-bind="fieldBinding" @input="update" @blur="visited = true" />
    <div v-if="nearLimit || isMissing" :id="noteId" class="mt-1 flex justify-between gap-3">
      <span v-if="isMissing" :class="fieldNoteClass">
        <svg v-bind="iconAttrs" class="mt-0.5 size-3.5 flex-none">
          <path :d="noticeIconPath" />
        </svg>
        {{ missing }}
      </span>
      <span v-if="nearLimit" class="ml-auto flex-none text-xs font-bold text-warn">
        <span aria-hidden="true">{{ value.length }} / {{ max }}</span>
        <span class="sr-only">{{ t('fields.counter', { count: value.length, max }) }}</span>
      </span>
    </div>
  </div>
</template>

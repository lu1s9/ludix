<script setup lang="ts">
// Sharing by link. Only shown when the app has a backend configured.
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { cloudEnabled } from '@/cloud/client'
import { resolveText } from '@/core/activity'
import { buildEmbedCode } from '@/core/export'
import type { Activity } from '@/core/types'
import { cloudStorage } from '@/session'
import {
  checkboxClass,
  checkLabelClass,
  fieldLabelClass,
  inputClass,
  linkButtonClass,
} from './editorStyles'

const props = defineProps<{ activity: Activity }>()
const { t } = useI18n()

const shared = ref(false)
const state = ref<'loading' | 'ready' | 'error'>('loading')
const copied = ref<'link' | 'embed'>()

const origin = window.location.origin
const link = computed(() => `${origin}/play/${props.activity.id}`)
const embedCode = computed(() =>
  buildEmbedCode(
    `${origin}/embed/${props.activity.id}`,
    resolveText(props.activity.title, props.activity.locales[0]),
  ),
)

async function load() {
  const cloud = cloudStorage.value
  if (!cloud) return
  state.value = 'loading'
  try {
    shared.value = await cloud.isShared(props.activity.id)
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}

async function toggle(event: Event) {
  const cloud = cloudStorage.value
  const wanted = (event.target as HTMLInputElement).checked
  if (!cloud) return
  try {
    await cloud.setShared(props.activity.id, wanted)
    shared.value = wanted
    state.value = 'ready'
  } catch {
    // Show what is really stored, not what was clicked.
    ;(event.target as HTMLInputElement).checked = shared.value
    state.value = 'error'
  }
}

async function copy(what: 'link' | 'embed') {
  try {
    await navigator.clipboard.writeText(what === 'link' ? link.value : embedCode.value)
    copied.value = what
    setTimeout(() => (copied.value = undefined), 2000)
  } catch {
    // Clipboard access can be denied; the text stays selectable.
  }
}

const select = (event: Event) => (event.target as HTMLInputElement).select()

watch(cloudStorage, load, { immediate: true })
</script>

<template>
  <section v-if="cloudEnabled">
    <h3 class="text-sm font-extrabold tracking-wider uppercase">{{ t('share.withLink') }}</h3>

    <p v-if="!cloudStorage" class="mt-1 text-sm text-ink-muted">
      {{ t('share.signInFirst') }}
      <RouterLink :to="{ name: 'login' }" :class="linkButtonClass">
        {{ t('nav.signIn') }} →
      </RouterLink>
    </p>

    <template v-else>
      <label :class="[checkLabelClass, 'mt-1']">
        <input
          type="checkbox"
          :class="checkboxClass"
          :checked="shared"
          :disabled="state === 'loading'"
          @change="toggle"
        />
        <span>{{ t('share.toggle') }}</span>
      </label>
      <p v-if="state === 'error'" class="mt-1 text-sm font-medium text-danger" role="alert">
        {{ t('share.error') }}
      </p>

      <div v-if="shared" class="mt-2 space-y-3">
        <div>
          <label for="share-link" :class="fieldLabelClass">{{ t('share.link') }}</label>
          <input
            id="share-link"
            readonly
            :class="[inputClass, 'mt-1 text-sm']"
            :value="link"
            @focus="select"
          />
          <button type="button" :class="linkButtonClass" @click="copy('link')">
            {{ copied === 'link' ? t('export.copied') : t('share.copyLink') }}
          </button>
        </div>
        <div>
          <label for="share-embed" :class="fieldLabelClass">{{ t('share.embed') }}</label>
          <textarea
            id="share-embed"
            readonly
            rows="3"
            :class="[inputClass, 'mt-1 font-mono text-sm']"
            :value="embedCode"
            @focus="select"
          />
          <button type="button" :class="linkButtonClass" @click="copy('embed')">
            {{ copied === 'embed' ? t('export.copied') : t('export.copy') }}
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

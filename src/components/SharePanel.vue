<script setup lang="ts">
// Sharing by link. Only shown when the app has a backend configured.
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { cloudEnabled } from '@/cloud/client'
import { useRequest } from '@/composables/useRequest'
import { resolveText } from '@/core/activity'
import { buildEmbedCode } from '@/core/export'
import { canNativeShare, nativeShare, publicOrigin } from '@/core/platform'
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
/** Changing the switch: waiting for the answer, or the last change failed. */
const toggleState = ref<'idle' | 'saving' | 'error'>('idle')
const copied = ref<'link' | 'embed'>()

const origin = publicOrigin()
const showNativeShare = canNativeShare()
const link = computed(() => `${origin}/play/${props.activity.id}`)
const embedCode = computed(() =>
  buildEmbedCode(
    `${origin}/embed/${props.activity.id}`,
    resolveText(props.activity.title, props.activity.locales[0]),
  ),
)

/** Asks the account whether the activity is shared now. */
const current = useRequest(async () => {
  const cloud = cloudStorage.value
  if (cloud) shared.value = await cloud.isShared(props.activity.id)
})

function load() {
  toggleState.value = 'idle'
  if (cloudStorage.value) void current.run()
}

async function toggle(event: Event) {
  const cloud = cloudStorage.value
  const input = event.target as HTMLInputElement
  const wanted = input.checked
  if (!cloud) return
  toggleState.value = 'saving'
  try {
    await cloud.setShared(props.activity.id, wanted)
    shared.value = wanted
    toggleState.value = 'idle'
  } catch {
    // Show what is really stored, not what was clicked.
    input.checked = shared.value
    toggleState.value = 'error'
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

async function shareViaSystem() {
  try {
    const title = resolveText(props.activity.title, props.activity.locales[0]) || t('app.name')
    const result = await nativeShare({ title, url: link.value })
    if (result === 'unsupported') await copy('link')
  } catch {
    // Share sheet dismissed or unavailable.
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
          :disabled="current.state.value !== 'success' || toggleState === 'saving'"
          @change="toggle"
        />
        <span>{{ t('share.toggle') }}</span>
      </label>
      <p v-if="toggleState === 'error'" class="mt-1 text-sm font-medium text-danger" role="alert">
        {{ t('share.error') }}
      </p>
      <!-- Not knowing the current state is a different failure: the switch waits for it. -->
      <p
        v-else-if="current.state.value === 'error'"
        class="mt-1 text-sm font-medium text-danger"
        role="alert"
      >
        {{ t('share.loadError') }}
        {{ current.attempts.value >= 2 ? t('request.keepsFailing') : '' }}
        <button type="button" :class="linkButtonClass" @click="current.retry()">
          {{ t('request.retry') }}
        </button>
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
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" :class="linkButtonClass" @click="copy('link')">
              {{ copied === 'link' ? t('export.copied') : t('share.copyLink') }}
            </button>
            <button
              v-if="showNativeShare"
              type="button"
              :class="linkButtonClass"
              @click="shareViaSystem"
            >
              {{ t('share.nativeShare') }}
            </button>
          </div>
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

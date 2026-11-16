<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { registry } from '@/activities/registry'
import { cloudEnabled } from '@/cloud/client'
import { linkButtonClass } from '@/components/editorStyles'
import LoadError from '@/components/LoadError.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { useRequest } from '@/composables/useRequest'
import { preferredLocale } from '@/core/activity'
import type { Activity } from '@/core/types'
import PlayerShell from '@/player/PlayerShell.vue'
import { activeStorage, loadPlayable } from '@/session'

const props = defineProps<{
  id: string
  /** Embedded in another site: only the activity, no navigation. */
  bare?: boolean
}>()
const { t, locale } = useI18n()

const activity = ref<Activity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
// Fails only when the answer is unknown (network, server), which is worth
// retrying. A link that leads nowhere is "missing": trying again changes nothing.
const loader = useRequest(() => loadPlayable(props.id))
/** Only the owner gets the links back into the app. */
const isOwn = ref(false)
const definition = computed(() => activity.value && registry[activity.value.type])

async function open(request: Promise<boolean>) {
  if (!(await request)) return
  activity.value = loader.data.value
  loadState.value = definition.value ? 'ready' : 'missing'
  if (!props.bare && activity.value) {
    const storage = await activeStorage()
    isOwn.value = Boolean(await storage.get(props.id).catch(() => undefined))
  }
}

onMounted(() => open(loader.run()))
</script>

<template>
  <div
    v-if="loader.state.value === 'error' || (loadState === 'loading' && loader.attempts.value > 1)"
    :class="bare ? 'p-4' : 'mx-auto max-w-2xl'"
  >
    <LoadError
      :title="t('play.loadError')"
      :attempts="loader.attempts.value"
      :busy="loader.state.value === 'loading'"
      @retry="open(loader.retry())"
    >
      <RouterLink v-if="!bare" :to="{ name: 'home' }" :class="linkButtonClass">
        {{ t('play.goHome') }}
      </RouterLink>
    </LoadError>
  </div>

  <!-- The shape of the player, shown only when the wait is long enough to notice. -->
  <div
    v-else-if="loadState === 'loading'"
    :class="bare ? 'p-4' : 'mx-auto mt-4 max-w-2xl'"
    aria-busy="true"
  >
    <span class="sr-only" role="status">{{ loader.slow.value ? t('common.loading') : '' }}</span>
    <div v-if="loader.slow.value" class="space-y-4 rounded-card border border-line bg-white p-5">
      <SkeletonBlock class="h-7 w-2/3" />
      <SkeletonBlock class="h-4 w-1/2" />
      <SkeletonBlock class="h-14" />
      <SkeletonBlock class="h-14" />
      <SkeletonBlock class="h-14" />
    </div>
  </div>

  <div v-else-if="!activity || !definition" class="p-4">
    <!-- With accounts, a link that leads nowhere was most likely shared and then withdrawn. -->
    <p class="text-ink-muted">
      {{ t(bare || cloudEnabled ? 'play.unavailable' : 'common.notFound') }}
    </p>
    <RouterLink v-if="!bare" :to="{ name: 'home' }" :class="[linkButtonClass, 'mt-2 -ml-2']">
      {{ t('play.goHome') }}
    </RouterLink>
  </div>

  <PlayerShell
    v-else-if="bare"
    :activity="activity"
    :locale="preferredLocale(activity, locale)"
    :player="definition.Player"
  />

  <div v-else>
    <div v-if="isOwn" class="flex items-center justify-between gap-3">
      <RouterLink :to="{ name: 'library' }" class="text-sm text-indigo-700 hover:underline">
        ← {{ t('common.backToActivities') }}
      </RouterLink>
      <RouterLink
        :to="{ name: 'edit', params: { id: activity.id } }"
        class="text-sm font-medium text-indigo-700 hover:underline"
      >
        {{ t('common.edit') }}
      </RouterLink>
    </div>
    <div class="mx-auto mt-4 max-w-2xl overflow-hidden rounded-xl border border-slate-200">
      <PlayerShell
        :activity="activity"
        :locale="preferredLocale(activity, locale)"
        :player="definition.Player"
      />
    </div>
  </div>
</template>

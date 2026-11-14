<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { registry } from '@/activities/registry'
import { preferredLocale } from '@/core/activity'
import type { Activity } from '@/core/types'
import PlayerShell from '@/player/PlayerShell.vue'
import { activeStorage, findPlayable } from '@/session'

const props = defineProps<{
  id: string
  /** Embedded in another site: only the activity, no navigation. */
  bare?: boolean
}>()
const { t, locale } = useI18n()

const activity = ref<Activity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
/** Only the owner gets the links back into the app. */
const isOwn = ref(false)
const definition = computed(() => activity.value && registry[activity.value.type])

onMounted(async () => {
  activity.value = await findPlayable(props.id)
  loadState.value = definition.value ? 'ready' : 'missing'
  if (!props.bare && activity.value) {
    const storage = await activeStorage()
    isOwn.value = Boolean(await storage.get(props.id).catch(() => undefined))
  }
})
</script>

<template>
  <p v-if="loadState === 'loading'" class="p-4 text-slate-600">{{ t('common.loading') }}</p>

  <div v-else-if="!activity || !definition" class="p-4">
    <p class="text-slate-600">{{ t(bare ? 'play.unavailable' : 'common.notFound') }}</p>
    <RouterLink
      v-if="!bare"
      :to="{ name: 'home' }"
      class="mt-2 inline-block text-indigo-700 hover:underline"
    >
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

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { registry } from '@/activities/registry'
import { storage } from '@/core/storage'
import type { Activity } from '@/core/types'
import PlayerShell from '@/player/PlayerShell.vue'

const props = defineProps<{ id: string }>()
const { t } = useI18n()

const activity = ref<Activity>()
const loadState = ref<'loading' | 'ready' | 'missing'>('loading')
const definition = computed(() => activity.value && registry[activity.value.type])

onMounted(async () => {
  activity.value = await storage.get(props.id)
  loadState.value = definition.value ? 'ready' : 'missing'
})
</script>

<template>
  <p v-if="loadState === 'loading'" class="text-slate-600">{{ t('common.loading') }}</p>

  <div v-else-if="!activity || !definition">
    <p class="text-slate-600">{{ t('common.notFound') }}</p>
    <RouterLink :to="{ name: 'library' }" class="mt-2 inline-block text-indigo-700 hover:underline">
      {{ t('common.backToActivities') }}
    </RouterLink>
  </div>

  <div v-else>
    <div class="flex items-center justify-between gap-3">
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
      <PlayerShell :activity="activity" :locale="activity.locales[0]" :player="definition.Player" />
    </div>
  </div>
</template>

import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toasts } from '@/composables/useToasts'
import { createActivity } from '@/core/activity'
import type { ActivityType, Locale } from '@/core/types'
import { activeStorage } from '@/session'
import { registry } from './registry'

/**
 * Returns the action behind every "create" control: it saves a new, empty
 * activity of the given type and opens it in the Editor. When it cannot be
 * saved (no connection, account full) it says so and offers to try again.
 * Call it from a component's setup.
 */
export function useCreateActivity() {
  const { locale, t } = useI18n()
  const router = useRouter()

  return async function create(type: ActivityType) {
    const definition = registry[type]
    if (!definition) return
    // A new activity is written in the language the app is being used in.
    const activity = createActivity(type, definition.createDefaultContent(), locale.value as Locale)
    try {
      await (await activeStorage()).save(activity)
    } catch {
      toasts.error(t('common.createFailed'), () => void create(type))
      return
    }
    await router.push({ name: 'edit', params: { id: activity.id } })
  }
}

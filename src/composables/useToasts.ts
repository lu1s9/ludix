// Short notices shown over the page (ToastHost.vue draws them). A success
// goes away by itself; an error stays until it is closed or retried.
import { ref } from 'vue'

export interface Toast {
  id: number
  kind: 'success' | 'error'
  message: string
  /** Closes the notice and tries again what failed. */
  retry?: () => void
}

export const SUCCESS_TOAST_MS = 4000

export function createToasts() {
  const items = ref<Toast[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  let nextId = 1

  function dismiss(id: number) {
    clearTimeout(timers.get(id))
    timers.delete(id)
    items.value = items.value.filter((item) => item.id !== id)
  }

  function success(message: string): number {
    const id = nextId++
    items.value = [...items.value, { id, kind: 'success', message }]
    timers.set(
      id,
      setTimeout(() => dismiss(id), SUCCESS_TOAST_MS),
    )
    return id
  }

  function error(message: string, retry?: () => void): number {
    const id = nextId++
    const retryAndClose = retry
      ? () => {
          dismiss(id)
          retry()
        }
      : undefined
    items.value = [...items.value, { id, kind: 'error', message, retry: retryAndClose }]
    return id
  }

  return { items, success, error, dismiss }
}

/** The notices of the whole app. */
export const toasts = createToasts()

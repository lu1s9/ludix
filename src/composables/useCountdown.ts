// A wait the person can see: the seconds left before something can be asked again.
import { getCurrentScope, onScopeDispose, ref } from 'vue'

export function createCountdown() {
  /** Seconds left; 0 when nothing is being waited for. */
  const seconds = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  function stop() {
    clearInterval(timer)
    timer = undefined
    seconds.value = 0
  }

  function start(from: number) {
    stop()
    seconds.value = from
    timer = setInterval(() => {
      if (seconds.value <= 1) stop()
      else seconds.value--
    }, 1000)
  }

  if (getCurrentScope()) onScopeDispose(stop)

  return { seconds, start, stop }
}

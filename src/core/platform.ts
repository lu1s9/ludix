// Runtime platform helpers so web links, native sharing, and Capacitor Android
// work seamlessly from the same codebase.

const CANONICAL_ORIGIN = 'https://ludix.mx'

interface CapacitorRuntime {
  isNativePlatform?: () => boolean
  Plugins?: {
    Share?: {
      share: (options: {
        title?: string
        text?: string
        url?: string
        dialogTitle?: string
      }) => Promise<unknown>
    }
  }
}

function capacitorGlobal(): CapacitorRuntime | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as unknown as { Capacitor?: CapacitorRuntime }).Capacitor
}

/** True when running inside the packaged Capacitor Android/iOS app. */
export function isNativeApp(): boolean {
  return Boolean(capacitorGlobal()?.isNativePlatform?.())
}

/**
 * Origin used when building public share links (`/play/:id`, `/embed/:id`).
 * Inside Capacitor WebView the local origin is `https://localhost`, so public
 * links must always point to the canonical domain (`https://ludix.mx`).
 */
export function publicOrigin(): string {
  if (typeof window === 'undefined' || isNativeApp()) return CANONICAL_ORIGIN
  return window.location.origin
}

/** True when the current device offers a native share sheet (Capacitor or Web Share API). */
export function canNativeShare(): boolean {
  if (capacitorGlobal()?.Plugins?.Share?.share) return true
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function'
}

/**
 * Opens the OS share sheet (Capacitor Share plugin or Web Share API).
 * Returns `'shared'` when handled, `'cancelled'` when dismissed by the user,
 * or `'unsupported'` when the caller should fall back to copying the link.
 */
export async function nativeShare(options: {
  title: string
  text?: string
  url: string
}): Promise<'shared' | 'cancelled' | 'unsupported'> {
  const capShare = capacitorGlobal()?.Plugins?.Share
  if (capShare?.share) {
    try {
      await capShare.share({ ...options, dialogTitle: options.title })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && /cancel/i.test(error.message)) return 'cancelled'
      throw error
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(options)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      throw error
    }
  }

  return 'unsupported'
}

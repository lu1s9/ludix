// Native Android/Capacitor lifecycle integration: status bar styling, splash
// screen hide, hardware back button handling, and validated App Links routing.
import { App } from '@capacitor/app'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import type { Router } from 'vue-router'
import { isNativeApp } from './platform'

const ALLOWED_DEEP_LINK_ORIGINS = new Set(['https://ludix.mx', 'https://www.ludix.mx'])

/** Extracts a safe in-app route from an incoming App Link, or undefined if untrusted. */
export function parseDeepLinkPath(rawUrl: string): string | undefined {
  try {
    const parsed = new URL(rawUrl)
    if (!ALLOWED_DEEP_LINK_ORIGINS.has(parsed.origin)) return undefined
    const path = `${parsed.pathname}${parsed.search}${parsed.hash}`
    return path.startsWith('/') ? path : undefined
  } catch {
    return undefined
  }
}

export function initNativeApp(router: Router): void {
  if (!isNativeApp()) return

  void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined)
  void StatusBar.setBackgroundColor({ color: '#111827' }).catch(() => undefined)

  void router.isReady().then(() => {
    void SplashScreen.hide().catch(() => undefined)
  })

  // Hardware back button: step back through Vue Router history before exiting.
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack && router.currentRoute.value.name !== 'home') {
      router.back()
    } else {
      void App.exitApp()
    }
  })

  // Android App Links (https://ludix.mx/play/:id, /explorar/:slug, etc.).
  void App.addListener('appUrlOpen', ({ url }) => {
    const target = parseDeepLinkPath(url)
    if (target) void router.push(target)
  })
}

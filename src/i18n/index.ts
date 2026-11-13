import { createI18n } from 'vue-i18n'
import { LOCALES, type Locale } from '@/core/types'
import en from './en.json'
import es from './es.json'

const STORAGE_KEY = 'locale'
const DEFAULT_LOCALE: Locale = 'es'

function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale)
}

// Saved choice first, then the browser language, then the default.
function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    // Storage can be blocked (private mode); fall through to the browser language.
  }
  const browser = navigator.language.slice(0, 2)
  return isLocale(browser) ? browser : DEFAULT_LOCALE
}

export const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: { es, en },
})

export function setLocale(locale: Locale): void {
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // The choice still applies for this visit.
  }
}

document.documentElement.lang = i18n.global.locale.value

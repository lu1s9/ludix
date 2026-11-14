import { createI18n } from 'vue-i18n'
import { LOCALES, type Locale } from '@/core/types'

/** The texts of one language: nested groups of strings. */
type LocaleMessage = { [key: string]: string | LocaleMessage }

// One file per language, named after its code (es.json, en.json…). They are
// picked up automatically: a new language needs no change here.
const files = import.meta.glob<LocaleMessage>('./*.json', {
  eager: true,
  import: 'default',
})
const messages = Object.fromEntries(
  LOCALES.map((locale) => [locale, files[`./${locale}.json`] ?? {}]),
) as Record<Locale, LocaleMessage>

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
  // Texts missing from a translation fall back to the default language.
  messages,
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

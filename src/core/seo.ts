import rawLandings from './seoLandings.json'
import type { ActivityType, Locale } from './types'

export const SITE_URL = 'https://ludix.mx'
export const OG_IMAGE_URL = `${SITE_URL}/og-image.png`

export interface FaqEntry {
  question: string
  answer: string
}

export interface LandingCopy {
  title: string
  description: string
  h1: string
  lead: string
  highlights: [string, string, string]
  faq: FaqEntry[]
}

export interface ActivityLanding {
  slug: string
  type: ActivityType
  copy: Record<Locale, LandingCopy>
}

export const ACTIVITY_LANDINGS = rawLandings as unknown as readonly ActivityLanding[]

export function findActivityLandingBySlug(slug: string): ActivityLanding | undefined {
  return ACTIVITY_LANDINGS.find((entry) => entry.slug === slug)
}

export function findActivityLandingByType(type: ActivityType): ActivityLanding | undefined {
  return ACTIVITY_LANDINGS.find((entry) => entry.type === type)
}

export interface PageSeoOptions {
  title: string
  description: string
  path: string
  noindex?: boolean
  faq?: FaqEntry[]
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function setCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', url)
}

function setFaqJsonLd(faq?: FaqEntry[]) {
  const id = 'ludix-faq-jsonld'
  const existing = document.getElementById(id)
  if (!faq || faq.length === 0) {
    existing?.remove()
    return
  }
  const script = existing ?? document.createElement('script')
  script.id = id
  script.setAttribute('type', 'application/ld+json')
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  })
  if (!existing) document.head.appendChild(script)
}

/** Updates document title, canonical URL, Open Graph tags, robots directive and FAQ JSON-LD. */
export function applyPageSeo(options: PageSeoOptions): void {
  const canonicalUrl = `${SITE_URL}${options.path === '/' ? '/' : options.path}`
  document.title = options.title
  setMeta('name', 'description', options.description)
  setMeta('name', 'robots', options.noindex ? 'noindex, nofollow' : 'index, follow')
  setCanonical(canonicalUrl)
  setMeta('property', 'og:title', options.title)
  setMeta('property', 'og:description', options.description)
  setMeta('property', 'og:url', canonicalUrl)
  setMeta('name', 'twitter:title', options.title)
  setMeta('name', 'twitter:description', options.description)
  setFaqJsonLd(options.faq)
}

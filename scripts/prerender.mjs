// Generates static pre-rendered HTML files for public indexable routes so
// search engines and link previews receive complete metadata, JSON-LD and
// semantic HTML immediately before Vue mounts on the client.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE_URL = 'https://ludix.mx'
const root = fileURLToPath(new URL('..', import.meta.url))
const distDir = join(root, 'dist')
const template = readFileSync(join(distDir, 'index.html'), 'utf8')
const landings = JSON.parse(readFileSync(join(root, 'src/core/seoLandings.json'), 'utf8'))
const catalog = JSON.parse(readFileSync(join(root, 'src/core/curatedCatalog.json'), 'utf8'))
const es = JSON.parse(readFileSync(join(root, 'src/i18n/es.json'), 'utf8'))

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function toInlineJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function replaceTag(html, pattern, replacement) {
  return html.replace(pattern, () => replacement)
}

function resolveEs(localized) {
  return localized.es ?? localized.en ?? ''
}

function renderPage({ path, title, description, bodyHtml, extraJsonLd }) {
  const canonical = `${SITE_URL}${path === '/' ? '/' : path}`
  let html = template
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(description)}" />`,
  )
  html = replaceTag(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
  )
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  )

  if (extraJsonLd) {
    const tag = `<script id="ludix-faq-jsonld" type="application/ld+json">${toInlineJson(extraJsonLd)}</script>\n  </head>`
    html = html.replace('</head>', () => tag)
  }

  // Semantic fallback content inside #app; Vue replaces it cleanly when mounting.
  html = html.replace('<div id="app"></div>', () => `<div id="app">${bodyHtml}</div>`)
  return html
}

function writeRoute(path, html) {
  const targetDir = path === '/' ? distDir : join(distDir, path.replace(/^\//, ''))
  mkdirSync(targetDir, { recursive: true })
  writeFileSync(join(targetDir, 'index.html'), html)
}

// 1. Home page (/)
const homeLinks = landings
  .map((entry) => {
    const label = es.activityTypes[entry.type].label
    const desc = es.activityTypes[entry.type].description
    return `<li><a href="/crear/${escapeHtml(entry.slug)}">${escapeHtml(label)}</a> — ${escapeHtml(desc)}</li>`
  })
  .join('')

writeRoute(
  '/',
  renderPage({
    path: '/',
    title: es.seo.homeTitle,
    description: es.seo.homeDescription,
    bodyHtml: `
      <main>
        <h1>${escapeHtml(es.home.title)}</h1>
        <p>${escapeHtml(es.home.subtitle)}</p>
        <h2>${escapeHtml(es.home.typesTitle)}</h2>
        <ul>${homeLinks}</ul>
        <nav>
          <a href="/explorar">${escapeHtml(es.nav.explore)}</a> ·
          <a href="/privacy">${escapeHtml(es.legal.privacy.title)}</a> ·
          <a href="/terms">${escapeHtml(es.legal.terms.title)}</a>
        </nav>
      </main>
    `,
  }),
)

// 2. Seven activity landing pages (/crear/:slug)
for (const entry of landings) {
  const copy = entry.copy.es
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: copy.faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
  const examplesHtml = catalog
    .filter((item) => item.type === entry.type)
    .map(
      (item) =>
        `<li><a href="/explorar/${escapeHtml(item.slug)}">${escapeHtml(resolveEs(item.title))}</a> — ${escapeHtml(resolveEs(item.summary))}</li>`,
    )
    .join('')
  const highlightsHtml = copy.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
  const faqHtml = copy.faq
    .map((item) => `<h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p>`)
    .join('')
  const otherLinks = landings
    .filter((other) => other.slug !== entry.slug)
    .map(
      (other) =>
        `<li><a href="/crear/${escapeHtml(other.slug)}">${escapeHtml(es.activityTypes[other.type].label)}</a></li>`,
    )
    .join('')

  writeRoute(
    `/crear/${entry.slug}`,
    renderPage({
      path: `/crear/${entry.slug}`,
      title: copy.title,
      description: copy.description,
      extraJsonLd: faqJsonLd,
      bodyHtml: `
        <main>
          <nav><a href="/">Ludix</a> / ${escapeHtml(es.activityTypes[entry.type].label)}</nav>
          <h1>${escapeHtml(copy.h1)}</h1>
          <p>${escapeHtml(copy.lead)}</p>
          <h2>${escapeHtml(es.landing.examplesTitle)}</h2>
          <ul>${examplesHtml}</ul>
          <h2>${escapeHtml(es.landing.whatIncludes)}</h2>
          <ul>${highlightsHtml}</ul>
          <h2>${escapeHtml(es.landing.faqTitle)}</h2>
          ${faqHtml}
          <h2>${escapeHtml(es.landing.otherFormats)}</h2>
          <ul>${otherLinks}</ul>
        </main>
      `,
    }),
  )
}

// 3. Curated gallery (/explorar) and individual curated activities (/explorar/:slug)
const catalogLinks = catalog
  .map(
    (item) =>
      `<li><a href="/explorar/${escapeHtml(item.slug)}">${escapeHtml(resolveEs(item.title))}</a> (${escapeHtml(es.activityTypes[item.type].label)}) — ${escapeHtml(resolveEs(item.summary))}</li>`,
  )
  .join('')

writeRoute(
  '/explorar',
  renderPage({
    path: '/explorar',
    title: `${es.explore.title} · Ludix`,
    description: es.explore.seoDescription,
    bodyHtml: `
      <main>
        <h1>${escapeHtml(es.explore.title)}</h1>
        <p>${escapeHtml(es.explore.subtitle)}</p>
        <ul>${catalogLinks}</ul>
      </main>
    `,
  }),
)

for (const item of catalog) {
  const title = resolveEs(item.title)
  const summary = resolveEs(item.summary)
  const typeLabel = es.activityTypes[item.type].label
  const subjectLabel = es.explore.subjects[item.subject]
  const gradeLabel = es.explore.grades[item.grade]
  const typeLanding = landings.find((l) => l.type === item.type)

  writeRoute(
    `/explorar/${item.slug}`,
    renderPage({
      path: `/explorar/${item.slug}`,
      title: `${title} — ${typeLabel} | Ludix`,
      description: summary,
      bodyHtml: `
        <main>
          <nav><a href="/">Ludix</a> / <a href="/explorar">${escapeHtml(es.explore.title)}</a></nav>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(typeLabel)} · ${escapeHtml(subjectLabel)} · ${escapeHtml(gradeLabel)}</p>
          <p>${escapeHtml(summary)}</p>
          ${typeLanding ? `<p><a href="/crear/${escapeHtml(typeLanding.slug)}">${escapeHtml(typeLanding.copy.es.h1)}</a></p>` : ''}
        </main>
      `,
    }),
  )
}

// 4. Legal pages (/privacy, /terms)
for (const kind of ['privacy', 'terms']) {
  const page = es.legal[kind]
  const sectionsHtml = Object.values(page.sections)
    .map((sec) => `<h2>${escapeHtml(sec.title)}</h2><p>${escapeHtml(sec.body)}</p>`)
    .join('')
  writeRoute(
    `/${kind}`,
    renderPage({
      path: `/${kind}`,
      title: `${page.title} · Ludix`,
      description: page.intro,
      bodyHtml: `<main><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.intro)}</p>${sectionsHtml}</main>`,
    }),
  )
}

const totalPages = 1 + landings.length + 1 + catalog.length + 2
console.log(`prerender: generated ${totalPages} static HTML pages`)

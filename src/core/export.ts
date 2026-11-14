import { resolveText } from './activity'
import type { Activity, ActivityType } from './types'

/** The compiled player for one activity type, as plain text. */
export interface PlayerAssets {
  js: string
  css: string
}

/** Id of the element that carries the activity JSON inside an exported file. */
export const ACTIVITY_DATA_ID = 'activity-data'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * JSON that is safe inside a <script> element. Escaping every "<" means user
 * text such as "</script>" can neither close the element nor inject markup.
 */
function toInlineJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

// Code is ours, not user input, but a literal closing tag or comment opener
// inside it would still end the element early.
function toInlineScript(js: string): string {
  return js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
}

function toInlineStyle(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style')
}

/**
 * Builds a standalone HTML file for an activity: player code, styles and data
 * all inline, so it opens offline with a double click and needs no server.
 */
export function buildActivityHtml(activity: Activity, player: PlayerAssets): string {
  const locale = activity.locales[0] ?? 'es'
  return `<!doctype html>
<html lang="${escapeHtml(locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(resolveText(activity.title, locale))}</title>
<style>body{margin:0;background:#f8fafc}${toInlineStyle(player.css)}</style>
</head>
<body>
<div id="app"></div>
<script type="application/json" id="${ACTIVITY_DATA_ID}">${toInlineJson(activity)}</script>
<script>${toInlineScript(player.js)}</script>
</body>
</html>
`
}

/** A safe file name for the exported activity, derived from its title. */
export function exportFileName(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${slug || 'activity'}.html`
}

/** An iframe snippet pointing at an exported file the user hosts somewhere. */
export function buildEmbedCode(url: string, title: string): string {
  return `<iframe src="${escapeHtml(url.trim())}" title="${escapeHtml(title)}" width="100%" height="600" style="border:0" loading="lazy"></iframe>`
}

/**
 * Downloads the compiled player for a type. The files are produced by
 * `pnpm build:player` and served as static assets under `players/`.
 */
export async function fetchPlayerAssets(
  type: ActivityType,
  baseUrl: string,
): Promise<PlayerAssets> {
  const load = async (extension: 'js' | 'css') => {
    const response = await fetch(`${baseUrl}players/${type}.${extension}`)
    // A missing file can come back as the app's HTML page with status 200.
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
      throw new Error(`Player asset not found: ${type}.${extension}`)
    }
    return response.text()
  }
  const [js, css] = await Promise.all([load('js'), load('css')])
  return { js, css }
}

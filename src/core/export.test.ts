import { describe, expect, it } from 'vitest'
import { createActivity } from './activity'
import { ACTIVITY_DATA_ID, buildActivityHtml, buildEmbedCode, exportFileName } from './export'
import type { Activity } from './types'

const player = { js: 'window.playerLoaded=true', css: '.player{color:red}' }

function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    ...createActivity('multiple-choice', { questions: [], shuffle: false }, 'en'),
    title: { en: 'Capitals' },
    ...overrides,
  }
}

/** Reads the activity back the way the exported player does. */
function embeddedActivity(html: string): unknown {
  const open = `<script type="application/json" id="${ACTIVITY_DATA_ID}">`
  const start = html.indexOf(open) + open.length
  return JSON.parse(html.slice(start, html.indexOf('</script>', start)))
}

describe('buildActivityHtml', () => {
  it('includes the player code and styles inline', () => {
    const html = buildActivityHtml(activity(), player)
    expect(html).toContain(`<script>${player.js}</script>`)
    expect(html).toContain(player.css)
  })

  it('references no external files', () => {
    const html = buildActivityHtml(activity(), player)
    expect(html).not.toMatch(/\s(src|href)=/)
  })

  it('embeds the activity so it parses back unchanged', () => {
    const input = activity({ instructions: { en: 'Pick one & only one' } })
    expect(embeddedActivity(buildActivityHtml(input, player))).toEqual(input)
  })

  it('embeds the description of an image along with the image', () => {
    const input = activity({
      type: 'true-false',
      content: {
        shuffle: false,
        statements: [
          {
            id: 's1',
            text: { en: 'A dog' },
            image: 'data:image/png;base64,AAAA',
            imageAlt: { en: 'A brown dog & its "ball" </script>' },
            answer: true,
          },
        ],
      },
    })
    const html = buildActivityHtml(input, player)
    expect(html.match(/<\/script>/g)).toHaveLength(2)
    expect(embeddedActivity(html)).toStrictEqual(input)
  })

  it('sets the page language and title from the activity', () => {
    const html = buildActivityHtml(activity(), player)
    expect(html).toContain('<html lang="en">')
    expect(html).toContain('<title>Capitals</title>')
  })

  it('keeps user text containing </script> from closing the data element', () => {
    const input = activity({ title: { en: '</script><script>alert(1)</script>' } })
    const html = buildActivityHtml(input, player)
    // Only the two real script elements may be closed.
    expect(html.match(/<\/script>/g)).toHaveLength(2)
    expect(html).not.toContain('<script>alert(1)')
    expect(embeddedActivity(html)).toEqual(input)
  })

  it('escapes closing tags inside the player code and styles', () => {
    const html = buildActivityHtml(activity(), {
      js: 'var a="</script>"',
      css: '.a::after{content:"</style>"}',
    })
    expect(html.match(/<\/script>/g)).toHaveLength(2)
    expect(html.match(/<\/style>/g)).toHaveLength(1)
  })
})

describe('exportFileName', () => {
  it('turns a title into a lowercase file name without accents or symbols', () => {
    expect(exportFileName('Capitales de Europa: ¿Cuánto sabes?')).toBe(
      'capitales-de-europa-cuanto-sabes.html',
    )
  })

  it('falls back to a generic name when the title has no usable characters', () => {
    expect(exportFileName('')).toBe('activity.html')
    expect(exportFileName('¿¡!?')).toBe('activity.html')
  })
})

describe('buildEmbedCode', () => {
  it('builds an iframe pointing at the hosted file', () => {
    const code = buildEmbedCode(' https://example.org/capitals.html ', 'Capitals')
    expect(code).toContain('src="https://example.org/capitals.html"')
    expect(code).toContain('title="Capitals"')
    expect(code).toMatch(/^<iframe .*><\/iframe>$/)
  })

  it('escapes quotes so the url and title cannot break out of their attributes', () => {
    const code = buildEmbedCode('https://example.org/a.html" onload="x', 'Say "hi" <b>')
    expect(code).toContain('src="https://example.org/a.html&quot; onload=&quot;x"')
    expect(code).toContain('title="Say &quot;hi&quot; &lt;b&gt;"')
  })
})

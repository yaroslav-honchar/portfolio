import { deepEqual } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

const html = readFileSync(new URL('../../.next/server/app/index.html', import.meta.url), 'utf8')

const unruled: Record<string, string> = {
  note: 'the kind name on a glyph svg (Glyphs.tsx); `data-kind` selectors pick the glyph, the class itself has no rule',
  z: 'the kind name on a glyph svg (Glyphs.tsx); `data-kind` selectors pick the glyph, the class itself has no rule',
  sign: 'JS hook of useRisingSigns.ts (querySelectorAll), no style',
  still: 'JS hook of useRisingSigns.ts (the resting sign), no style',
}

const linkedCss = (): string[] =>
  [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="\/_next\/static\/([^"]+)"/g)].map(([, path]) =>
    readFileSync(new URL(`../../.next/static/${path}`, import.meta.url), 'utf8'),
  )

const unescapeHtml = (text: string) =>
  text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&amp;', '&')

const escapeClass = (name: string) => name.replace(/[^\w-]/g, (char) => `\\${char}`)

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const hasRule = (css: string, name: string) => new RegExp(`\\.${escapeRegExp(escapeClass(name))}(?![\\w\\-\\\\])`).test(css)

test('every class in the prerendered page has a rule in the built CSS', () => {
  const sheets = linkedCss()
  const css = sheets.join('\n')
  const classes = new Set(
    [...html.matchAll(/\sclass="([^"]*)"/g)].flatMap(([, value]) => unescapeHtml(value).split(/\s+/).filter(Boolean)),
  )
  const missing = [...classes].filter((name) => !(name in unruled) && !hasRule(css, name))

  deepEqual(sheets.length > 0, true)
  deepEqual(missing, [])
})

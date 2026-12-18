import { equal, match, ok } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

import { contrastRatio } from './contrast'

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')

const tokens = (selector: string): Record<string, string> => {
  const rule = css.match(new RegExp(`(?:^|[\\n}])${selector}\\{([^}]*)\\}`))

  ok(rule, `rule ${selector} not found`)
  return Object.fromEntries([...rule[1].matchAll(/(--[\w-]+):([^;]+)/g)].map((m) => [m[1], m[2]]))
}

const dark = { ...tokens('html'), ...tokens('html\\.dark') }
const { '--bg': bg, '--ink': ink, '--secondary': secondary, '--accent': accent, '--pad': pad, '--focus': focus } = dark

const cssColor = (hex: string, cssText = hex) => {
  ok(css.toLowerCase().includes(cssText), `${cssText} is not in globals.css`)
  return hex
}

const onAccent = cssColor('#241f32')
const demoInk = cssColor('#242234')
const demoSurfaces = [
  ...['#ffb27b', '#9cddc6', '#c6b6f3', '#ff7450', '#ffd082', '#ffe485'].map((hex) => cssColor(hex)),
  cssColor('#ffffff', '--color-demo-bubble: #fff;'),
]

const ratio = (a: string, b: string) => contrastRatio(a, b, bg)

test('dark theme tokens are all present', () => {
  for (const [name, value] of Object.entries({ bg, ink, secondary, accent, pad, focus })) match(value ?? '', /^#[0-9a-f]{6}$/i, name)
})

const textPairs: [string, string, string][] = [
  ['ink on page', ink, bg],
  ['ink on panel (cards, dialogs, tags)', ink, pad],
  ['secondary on page', secondary, bg],
  ['secondary on panel', secondary, pad],
  ['accent on page (role prompt)', accent, bg],
  ['page colour on ink (footer)', bg, ink],
  ['dark label on accent (Primary button, badge)', onAccent, accent],
  ...demoSurfaces.map((surface): [string, string, string] => [`demo ink on ${surface}`, demoInk, surface]),
]

for (const [name, foreground, background] of textPairs) {
  test(`text contrast ≥ 4.5: ${name}`, () => {
    ok(ratio(foreground, background) >= 4.5, `${name}: ${ratio(foreground, background).toFixed(2)}`)
  })
}

const controlPairs: [string, string, string][] = [
  ['icon ink on page (theme toggle, social, copy, reset)', ink, bg],
  ['icon ink on panel (dialog close, sound)', ink, pad],
  ['icon page colour on ink (footer)', bg, ink],
  ['accent underline on page (case links)', accent, bg],
  ['focus ring on page', focus, bg],
  ['focus ring on panel (dialogs)', focus, pad],
  ['focus ring on ink (footer)', focus, ink],
]

for (const [name, foreground, background] of controlPairs) {
  test(`control contrast ≥ 3: ${name}`, () => {
    ok(ratio(foreground, background) >= 3, `${name}: ${ratio(foreground, background).toFixed(2)}`)
  })
}

test('focus colour is declared in the CSS for both themes', () => {
  equal(tokens('html')['--focus'], '#4174ec')
  equal(tokens('html\\.dark')['--focus'], '#4a7ef0')
  match(css, /:focus-visible\{outline:3px solid var\(--focus\)/)
})

test('the notes over the cat stand out from the page in both themes', () => {
  const light = tokens('html')

  for (const [name, theme] of [['light', light], ['dark', dark]] as const) {
    const note = theme['--note']

    match(note ?? '', /^#[0-9a-f]{6}$/i, `${name} --note`)
    ok(contrastRatio(note, theme['--bg']) >= 3, `${name}: ${contrastRatio(note, theme['--bg']).toFixed(2)}`)
  }

  ok(ratio(secondary, bg) >= 3, 'zzz on the dark page')
})

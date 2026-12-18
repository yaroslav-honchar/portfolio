import { deepEqual, doesNotMatch, equal, match, ok } from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
// eslint-disable-next-line no-restricted-syntax
import * as simpleIcons from 'simple-icons'
import { test } from 'vitest'

import { pageMeta } from '@/config/pageMeta'
import { employmentAnchor, navSections, sectionIds, sections } from '@/config/sections'
import { caseList, education, featuredCaseList, formatYears, languages, profile, skillGroups, timeline } from '@/content'
import { defaultTheme, themeColor, themes, themeStorageKey } from '@/lib/theme'
import { logoIcons, technologies } from '@/widgets/game'

const html = readFileSync(new URL('../../.next/server/app/index.html', import.meta.url), 'utf8')
const cvHref = profile.cv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

test('the CV link points at the profile address, and no PDF ships with the site', () => {
  const link = html.match(new RegExp(`<a [^>]*href="${cvHref}"[^>]*>`))?.[0] ?? ''

  ok(link, 'the CV link is on the page')
  match(link, /\btarget="_blank"/)
  match(link, /\brel="noopener noreferrer"/)
  deepEqual(readdirSync(new URL('../../public/', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((name) => /\.pdf$/i.test(name)), [])
  doesNotMatch(html, /href="[^"]*\.pdf"/i)
})

test('ids are unique and every #anchor resolves', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])

  equal(new Set(ids).size, ids.length)
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) ok(ids.includes(id), `#${id} has no target`)
})

test('content is prerendered', () => {
  for (const entry of timeline) ok(html.includes(entry.kind === 'employment' ? entry.company : entry.title))
  const sectionOf = (id: string) => html.match(new RegExp(`<section [^>]*id="${id}"[^>]*>(.*?)</section>`, 's'))?.[1] ?? ''

  equal([...sectionOf(sectionIds.work).matchAll(/<button /g)].length, featuredCaseList.length)
  equal([...sectionOf(sectionIds.stack).matchAll(/<h3 /g)].length, skillGroups.length)
  ok(html.includes(profile.title))
})

test('every registry section is in the page once and the nav follows the registry', () => {
  for (const { id } of sections) equal([...html.matchAll(new RegExp(`(?<![\\w-])id="${id}"`, 'g'))].length, 1, `#${id} must appear exactly once`)
  deepEqual(navLinks(/<nav id="nav"[^>]*>(.*?)<\/nav>/s), navSections.map(({ id, label }) => ({ id, label })))
})

test('the Menu panel ships closed, with the menu button collapsed and the nav links in registry order', () => {
  const toggle = html.match(/<button[^>]*id="toggle"[^>]*>/)?.[0] ?? ''

  match(toggle, /aria-expanded="false"/)
  match(toggle, /aria-controls="menu"/)
  match(toggle, /aria-label="Menu"/)
  const dialog = html.match(/<dialog[^>]*id="menu"[^>]*>/)?.[0] ?? ''

  match(dialog, /aria-label="Site menu"/)
  doesNotMatch(dialog.replace(/\sclass="[^"]*"/, ''), /\sopen\b/)
  match(html, /<dialog[^>]*id="menu"[^>]*>.*?<button[^>]*aria-label="Close menu"/s)
  deepEqual(navLinks(/<dialog[^>]*id="menu"[^>]*>.*?<nav[^>]*>(.*?)<\/nav>/s), navSections.map(({ id, label }) => ({ id, label })))
})

const navLinks = (pattern: RegExp) => {
  const nav = html.match(pattern)?.[1] ?? ''

  return [...nav.matchAll(/<a [^>]*href="#([^"]+)"[^>]*>(.*?)<\/a>/g)].map((m) => ({ id: m[1], label: m[2].replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '') }))
}

test('sections appear in registry order', () => {
  const positions = sections.map(({ id }) => html.search(new RegExp(`(?<![\\w-])id="${id}"`)))

  deepEqual(positions, [...positions].sort((a, b) => a - b))
})

const sectionHtml = (id: string) => html.match(new RegExp(`<section[^>]*id="${id}"[^>]*>(.*?)</section>`, 's'))?.[1] ?? ''

const positionsOf = (markup: string, texts: string[]) =>
  texts.map((text) => {
    const at = markup.indexOf(text)

    ok(at >= 0, `"${text}" is not prerendered`)
    return at
  })

test('Selected work shows every featured Case with its metric, title and impact in order', () => {
  const markup = sectionHtml(sectionIds.work)
  const positions = positionsOf(markup, featuredCaseList.flatMap(({ metric, title, impact }) => [`>${metric}</span>`, title, impact]))

  deepEqual(positions, [...positions].sort((a, b) => a - b))
})

test('Education shows every study and the spoken languages', () => {
  const markup = sectionHtml('education')

  positionsOf(markup, education.flatMap((study) => [study.institution, study.programme, formatYears(study.period)]))
  positionsOf(markup, languages.map(({ language, level }) => `${language} — ${level}`))
})

test('Experience links every Case by its title', () => {
  const markup = sectionHtml('experience')

  for (const { title } of caseList) ok(markup.includes(`>${title}</button>`), `${title} is not linked from Experience`)
})

test('every Employment has its anchor in Experience', () => {
  const markup = sectionHtml('experience')

  for (const entry of timeline)
    if (entry.kind === 'employment') ok(markup.includes(`id="${employmentAnchor(entry.id)}"`), `${entry.company} has no anchor`)
})

test('prerendered theme-color follows the device theme', () => {
  const metas = [...html.matchAll(/<meta name="theme-color" ([^>]*?)\/?>/g)].map((m) => m[1])

  deepEqual(metas, [
    `content="${themeColor.light}" media="(prefers-color-scheme: light)"`,
    `content="${themeColor.dark}" media="(prefers-color-scheme: dark)"`,
  ])
})

test('the stored theme is applied by the one next-themes script, before any content, with our key, following the device until a choice is stored', () => {
  const inlineScripts = [...html.matchAll(/<script>(.*?)<\/script>/gs)].map((m) => m[1])
  const readers = inlineScripts.filter((code) => code.includes('localStorage'))

  equal(readers.length, 1, 'one inline script reads the stored theme (the hand-written pre-paint script is gone)')
  // Arguments: attribute, storage key, default, forced theme, themes, value map, enableSystem, enableColorScheme.
  ok(readers[0].endsWith(`("class",${JSON.stringify(themeStorageKey)},${JSON.stringify(defaultTheme)},null,${JSON.stringify(themes)},null,true,false)`), readers[0].slice(-120))
  const body = html.slice(html.indexOf('<body'))

  ok(body.indexOf(readers[0]) < body.indexOf('<header'), 'the theme script comes before the header')
})

// The RSC payload repeats the head's tags as data.
const head = html.match(/<head>(.*?)<\/head>/s)?.[1] ?? ''
const metaContents = (key: string) =>
  [...head.matchAll(/<meta ([^>]*)\/?>/g)]
    .map(([, attributes]) => attributes)
    .filter((attributes) => new RegExp(`(?:name|property)="${key}"`).test(attributes))
    .map((attributes) => attributes.match(/content="([^"]*)"/)?.[1])

test('title, description, Open Graph and Twitter tags appear once each and carry the Profile text', () => {
  const meta = pageMeta(profile)

  deepEqual([...head.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1]), [meta.title])
  equal(meta.title, `${profile.name} — ${profile.title}`)
  equal(meta.description, profile.description)
  deepEqual(metaContents('description'), [meta.description])
  deepEqual(metaContents('og:title'), [meta.title])
  deepEqual(metaContents('og:description'), [meta.description])
  deepEqual(metaContents('og:type'), ['website'])
  deepEqual(metaContents('twitter:card'), ['summary_large_image'])
  deepEqual(metaContents('twitter:title'), [meta.title])
  deepEqual(metaContents('twitter:description'), [meta.description])
})

// Next loads `.env` for the build; the test process does not, so the built address is read from the page.
const builtSiteUrl = head.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? ''

test('the canonical link and og:url name the same site address once', () => {
  ok(URL.canParse(builtSiteUrl), `canonical "${builtSiteUrl}" is not an absolute URL`)
  equal(new URL(builtSiteUrl).pathname, '/')
  equal([...head.matchAll(/<link rel="canonical"/g)].length, 1)
  deepEqual(metaContents('og:url'), [builtSiteUrl])
})

test('the link preview names no URL off the site and no phone number', () => {
  const origin = new URL(builtSiteUrl).origin
  const previewTags = [...head.matchAll(/<meta [^>]*(?:property="og:|name="twitter:)[^>]*>/g)].map(([tag]) => tag)

  ok(previewTags.length > 0, 'no preview tags in the head')

  for (const tag of previewTags) {
    const content = tag.match(/content="([^"]*)"/)?.[1] ?? ''
    const isUrl = /(?:og:url|og:image|twitter:image)"/.test(tag)

    if (isUrl) equal(new URL(content).origin, origin, tag)
    else doesNotMatch(content, /https?:|www\.|\.(?:dev|com|app)\b/i, tag)
    doesNotMatch(tag, /\+?\d[\d\s().-]{7,}\d/, `${tag} holds a phone-like number`)
  }
})

// `.body` is the file Next writes for a prerendered route handler or image.
const pngSize = (route: string) => {
  const bytes = readFileSync(new URL(`../../.next/server/app/${route}.body`, import.meta.url))

  equal(bytes.subarray(1, 4).toString(), 'PNG', `${route} is not a PNG`)
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

test('the share image is a 1200×630 PNG on the site, named once for Open Graph and once for Twitter, with alt text', () => {
  const [image] = metaContents('og:image')
  const url = new URL(image ?? '')

  equal(url.origin, new URL(builtSiteUrl).origin)
  equal(url.pathname, '/opengraph-image')
  deepEqual(metaContents('twitter:image'), [image])
  deepEqual([metaContents('og:image:width'), metaContents('og:image:height'), metaContents('og:image:type')], [['1200'], ['630'], ['image/png']])
  ok(metaContents('og:image:alt')[0]?.includes(profile.name), 'the image alt does not name the Profile')
  deepEqual(pngSize('opengraph-image'), { width: 1200, height: 630 })
})

test('the head links the cat icons and the manifest, and no data: favicon is left', () => {
  const links = [...head.matchAll(/<link ([^>]*)\/?>/g)].map(([, attributes]) => attributes)
  const iconLinks = links.filter((attributes) => /rel="(?:icon|apple-touch-icon)"/.test(attributes))
  const described = iconLinks.map((attributes) => [attributes.match(/rel="([^"]*)"/)?.[1], attributes.match(/href="\/([\w.-]+)\?/)?.[1], attributes.match(/sizes="([^"]*)"/)?.[1], attributes.match(/type="([^"]*)"/)?.[1]])

  deepEqual(described, [
    ['icon', 'icon.svg', 'any', 'image/svg+xml'],
    ['apple-touch-icon', 'apple-icon', '180x180', 'image/png'],
  ])
  deepEqual(pngSize('apple-icon'), { width: 180, height: 180 })
  ok(links.some((attributes) => attributes.includes('rel="manifest" href="/manifest.webmanifest"')), 'no manifest link')
  doesNotMatch(head, /href="data:/)
})

test('the build serves the tab icon exactly as src/app/icon.svg', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url))

  ok(read('../../.next/server/app/icon.svg.body').equals(read('../../src/app/icon.svg')))
})

test('the manifest names the Profile, starts at the root in the browser and lists the cat icons the build serves', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../.next/server/app/manifest.webmanifest.body', import.meta.url), 'utf8'))
  const routes = readdirSync(new URL('../../.next/server/app/', import.meta.url))

  equal(manifest.name, profile.name)
  equal(manifest.short_name, profile.name)
  equal(manifest.start_url, '/')
  equal(manifest.display, 'browser')
  ok(Object.values<string>(themeColor).includes(manifest.theme_color))
  ok(Object.values<string>(themeColor).includes(manifest.background_color))
  deepEqual(manifest.icons, [
    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
  ])
  ok(!routes.some((name) => /^icon\d*\.body$/.test(name)), 'a generated (bulb) icon route is left')
})

const chunksDir = new URL('../../.next/static/chunks/', import.meta.url)
const scripts = readdirSync(chunksDir, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.endsWith('.js'))
  .map((name) => ({ name, code: readFileSync(new URL(name, chunksDir), 'utf8') }))
const isFirstLoad = (name: string) => html.includes(name.split('/').at(-1)!)

// From the manifest: an old chunk left in `.next/` must not pass for a lazy one.
const lazyFiles: string[] = Object.values(
  JSON.parse(readFileSync(new URL('../../.next/server/app/page/react-loadable-manifest.json', import.meta.url), 'utf8')) as Record<
    string,
    { files: string[] }
  >,
).flatMap(({ files }) => files)
const isLazy = (name: string) => lazyFiles.some((file) => file.endsWith(`/${name.split('/').at(-1)}`))

test('the game field and the game core load only when the game window opens', () => {
  const fieldMarker = 'data-game-field'
  const coreMarker = 'allKindsFromDistance'
  const fieldChunks = scripts.filter(({ code }) => code.includes(fieldMarker))
  const coreChunks = scripts.filter(({ code }) => code.includes(coreMarker))

  ok(fieldChunks.length > 0, 'no chunk holds the game field — its marker in this test is stale')
  ok(coreChunks.length > 0, 'no chunk holds the game core — its marker in this test is stale')
  for (const { name } of [...fieldChunks, ...coreChunks]) ok(!isFirstLoad(name), `${name} is referenced by the first page load`)
  ok(!html.includes(fieldMarker), 'the game field is prerendered')

  ok([...fieldChunks, ...coreChunks].some(({ name }) => isLazy(name)), 'no game chunk is listed as a dynamic import of the page')
})

test('the validation library loads only with the contact form\'s check', () => {
  const zodChunks = scripts.filter(({ code }) => code.includes('_zod'))

  // `isLazy` knows only `next/dynamic`; a plain `import()` is named in the script that calls it.
  const isImportedByPage = (name: string) => scripts.some((script) => isFirstLoad(script.name) && script.code.includes(name))

  ok(zodChunks.some(({ name }) => isImportedByPage(name)), 'no chunk the page imports later holds zod — the marker in this test is stale')
  for (const { name } of zodChunks) ok(!isFirstLoad(name), `${name} holds zod and is referenced by the first page load`)
})

test('the game sound ships only in the lazily loaded game code', () => {
  const soundChunks = scripts.filter(({ code }) => code.includes('createOscillator'))

  ok(soundChunks.length > 0, 'no chunk holds the game sound — the marker in this test is stale')

  for (const { name } of soundChunks) {
    ok(!isFirstLoad(name), `${name} holds the game sound and is referenced by the first page load`)
    ok(isLazy(name), `${name} holds the game sound but is not a dynamic import of the page`)
  }
})

test('the code ships the art of exactly the 15 game logos, only in the lazily loaded game code', () => {
  const gamePaths = new Set(technologies.map((technology) => logoIcons[technology].path))

  for (const path of gamePaths) {
    const holders = scripts.filter(({ code }) => code.includes(path))

    ok(holders.length > 0, `logo path ${path.slice(0, 24)}… is not shipped`)

    for (const { name } of holders) {
      ok(!isFirstLoad(name), `${name} holds a logo and is referenced by the first page load`)
      ok(isLazy(name), `${name} holds a logo but is not a dynamic import of the page`)
    }

    ok(!html.includes(path), 'a logo is in the prerendered page')
  }

  const otherPaths = new Set(
    Object.values(simpleIcons)
      .map(({ path }) => path)
      .filter((path) => !gamePaths.has(path)),
  )

  ok(otherPaths.size > 3000, 'the icon set did not load')
  ok(otherPaths.has(simpleIcons.siAngular.path))
  const pathLiterals = scripts.flatMap(({ name, code }) => [...code.matchAll(/(["'`])([Mm][-.\d][^"'`]*)\1/g)].map((match) => ({ name, path: match[2] })))

  equal(new Set(pathLiterals.filter(({ path }) => gamePaths.has(path)).map(({ path }) => path)).size, gamePaths.size, 'the path scan misses shipped logos — its pattern is stale')
  deepEqual(pathLiterals.filter(({ path }) => otherPaths.has(path)), [], 'paths of other brands are shipped')
  for (const { name, code } of scripts) ok(!code.includes(simpleIcons.siAngular.path), `${name} holds the Angular logo`)
})

test('the theme bulb is prerendered in the header as a named button after every other header control, lit-or-off left to CSS', () => {
  const header = html.match(/<header[^>]*>(.*?)<\/header>/s)?.[1] ?? ''
  const button = header.match(/<button [^>]*id="theme"[^>]*>(.*?)<\/button>/s)

  ok(button, 'no #theme button in the header')
  const [tag] = button[0].match(/<button [^>]*>/)!

  match(tag, /aria-label="Switch to dark theme"/)
  match(tag, /aria-describedby="themeState"/)
  match(button[1], /<span id="themeState"[^>]*>Light theme is on<\/span>/)
  equal([...button[1].matchAll(/<svg [^>]*viewBox=/g)].length, 1)
  equal([...button[1].matchAll(/class="fill-bulb-glass" d="M/g)].length, 1)
  equal([...button[1].matchAll(/class="fill-bulb-halo dark:hidden" d="M/g)].length, 1, 'the glow is in the markup; the dark theme hides it with CSS')
  const after = header.slice(header.indexOf(button[0]) + button[0].length)

  ok(!/<(a|button|input|select|textarea)\b/.test(after), 'a header control follows the bulb')
  const toolsEnd = header.indexOf('</dialog></div>')

  ok(toolsEnd > 0 && header.indexOf(button[0]) > toolsEnd, 'the bulb sits among the header tools')
  ok(!/<use href="#(sun|moon)"/.test(html), 'the old sun or moon icon is still there')
})

test('the header and the Menu panel each ship one sound button, named Sound and on (the default) before hydration', () => {
  const soundButtons = (markup: string) => [...markup.matchAll(/<button [^>]*aria-label="Sound"[^>]*>/g)].map(([tag]) => tag)
  const header = html.match(/<header[^>]*>(.*?)<\/header>/s)?.[1] ?? ''
  const menu = header.match(/<dialog[^>]*id="menu"[^>]*>(.*?)<\/dialog>/s)?.[1] ?? ''
  const [inPanel] = soundButtons(menu)
  const inBar = soundButtons(header.replace(menu, ''))

  equal(inBar.length, 1, 'one sound button in the header bar')
  ok(inPanel, 'a sound button in the Menu panel')
  for (const tag of [inBar[0], inPanel]) match(tag, /aria-pressed="true"/)
  match(header, new RegExp(`<a [^>]*href="${cvHref}"[^>]*>(?:(?!</a>).)*</a><button [^>]*aria-label="Sound"`, 's'))
  ok(menu.indexOf('aria-label="Sound"') > menu.indexOf('</nav>'))
})

test('the signs over the cat are prerendered empty, out of the accessibility tree: a pool of 3 and a still sign, each with the ♫ and the Z in pixels', () => {
  const overCat = html.match(/<div class="[^"]*" aria-hidden="true">((?:(?!aria-hidden=).)*?)<\/div><canvas/s)?.[1] ?? ''

  ok(overCat, 'no aria-hidden wrapper of the signs before the desk canvas')
  const signs = [...overCat.matchAll(/<span class="(sign [^"]*)"( hidden="")?>(.*?)<\/span>/gs)]

  equal(signs.length, 4, 'three pooled signs and one still sign')
  deepEqual(signs.map(([, classes, hidden]) => [classes.split(' ').includes('still'), Boolean(hidden)]), [[false, false], [false, false], [false, false], [true, true]])

  for (const [, , , glyphs] of signs) {
    deepEqual([...glyphs.matchAll(/<svg class="(\w+)[ "][^>]*shape-rendering="crispEdges"[^>]*><path d="M/g)].map(([, kind]) => kind), ['note', 'z'])
  }

  ok(!/ data-kind="/.test(overCat), 'no sign shows before the desk releases one')
  ok(!/tabindex|<button|<a /.test(overCat), 'a sign can take focus')
})

const filesIn = (dir: URL) => readdirSync(dir, { recursive: true, encoding: 'utf8' })
const publicDir = new URL('../../public/', import.meta.url)

const mp3Frames = (bytes: Buffer) => {
  const bitrates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
  const sampleRates = [44100, 48000, 32000]
  let at = bytes.subarray(0, 3).toString() === 'ID3' ? 10 + ((bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9]) : 0
  const frames: Array<{ sampleRate: number; isMono: boolean }> = []

  while (at + 4 <= bytes.length) {
    const [sync, version, rates, mode] = bytes.subarray(at, at + 4)

    // MPEG-1, Layer III.
    if (sync !== 0xff || (version & 0xfe) !== 0xfa) break
    const sampleRate = sampleRates[(rates >> 2) & 3]
    const length = Math.floor((144 * bitrates[rates >> 4] * 1000) / sampleRate) + ((rates >> 1) & 1)

    frames.push({ sampleRate, isMono: mode >> 6 === 3 })
    at += length
  }

  return { frames, end: at }
}

test('the purr ships as one compressed mono MP3 of about 8 s, at most 80 KB', () => {
  const bytes = readFileSync(new URL('sounds/purr.mp3', publicDir))

  ok(bytes.length <= 80 * 1024, `purr.mp3 is ${bytes.length} bytes`)
  const { frames, end } = mp3Frames(bytes)

  ok(end >= bytes.length - 128, 'the MP3 frames do not run to the end of the file')
  ok(frames.every(({ isMono, sampleRate }) => isMono && sampleRate === 44100), 'not mono 44.1 kHz throughout')
  const seconds = (frames.length * 1152) / 44100

  ok(seconds >= 8 && seconds <= 8.3, `${seconds.toFixed(2)} s`)
})

test('the plant\'s sound ships as one compressed AAC file of at most 40 KB', () => {
  const bytes = readFileSync(new URL('sounds/harp-boing.m4a', publicDir))

  ok(bytes.length <= 40 * 1024, `harp-boing.m4a is ${bytes.length} bytes`)
  equal(bytes.subarray(4, 11).toString(), 'ftypM4A', 'not an M4A (AAC) file')
})

test('the light switch\'s click ships as one compressed AAC file of at most 16 KB', () => {
  const bytes = readFileSync(new URL('sounds/click-light-switch.m4a', publicDir))

  ok(bytes.length <= 16 * 1024, `click-light-switch.m4a is ${bytes.length} bytes`)
  equal(bytes.subarray(4, 11).toString(), 'ftypM4A', 'not an M4A (AAC) file')
})

test('the coffee rush\'s typing ships as one compressed AAC file of at most 32 KB', () => {
  const bytes = readFileSync(new URL('sounds/typing.m4a', publicDir))

  ok(bytes.length <= 32 * 1024, `typing.m4a is ${bytes.length} bytes`)
  equal(bytes.subarray(4, 11).toString(), 'ftypM4A', 'not an M4A (AAC) file')
})

test('only the four recordings ship, and no WAV', () => {
  const audio = [...filesIn(publicDir), ...filesIn(new URL('../../.next/', import.meta.url))].filter((name) => /\.(wav|mp3|ogg|m4a)$/i.test(name))

  deepEqual(audio.filter((name) => /\.wav$/i.test(name)), [], 'a WAV ships')
  deepEqual(filesIn(publicDir).filter((name) => /\.(wav|mp3|ogg|m4a)$/i.test(name)).sort(), ['sounds/click-light-switch.m4a', 'sounds/harp-boing.m4a', 'sounds/purr.mp3', 'sounds/typing.m4a'], 'the shipped recordings changed')
})

test('the first page load requests no recording: each is fetched only by a first-load script, after a press', () => {
  ok(!/<audio\b/.test(html))

  for (const url of ['/sounds/purr.mp3', '/sounds/harp-boing.m4a', '/sounds/click-light-switch.m4a', '/sounds/typing.m4a']) {
    ok(!html.includes(url.split('/').at(-1)!), `the page itself refers to ${url} (a preload, an audio tag)`)
    ok(scripts.some(({ name, code }) => isFirstLoad(name) && code.includes(url)), `no first-load script holds ${url} — the marker is stale`)
  }
})

test('the footer credits each sound with its title: the author links to the sound and the licence to its deed, all opening like the page\'s other external links', () => {
  const footer = (html.match(/<footer[^>]*>(.*?)<\/footer>/s)?.[1] ?? '').replace(/<!-- -->/g, '')

  const expected = [
    { text: 'Purr sound: “The cat purrs” by SiriusParsec, CC BY 4.0, shortened', sound: 'https://freesound.org/people/SiriusParsec/sounds/532700/', licence: 'https://creativecommons.org/licenses/by/4.0/' },
    { text: 'Light switch sound: “ClickingOfLightSwitch” by 150112, CC BY-NC 3.0', sound: 'https://freesound.org/people/150112/sounds/324727/', licence: 'https://creativecommons.org/licenses/by-nc/3.0/' },
  ]

  const github = html.match(new RegExp(`<a [^>]*href="${profile.github}"[^>]*target="_blank"[^>]*>`))?.[0] ?? ''

  match(github, /rel="noopener/, 'the GitHub link no longer opens in a new tab without an opener')

  for (const { text, sound, licence } of expected) {
    const label = text.split(':')[0]
    const credit = footer.match(new RegExp(`<p [^>]*>(${label}:.*?)</p>`, 's'))?.[1] ?? ''

    equal(credit.replace(/<[^>]+>/g, ''), text)
    const links = [...credit.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map(([, attributes]) => attributes)

    equal(links.length, 2, `${label}: author and licence links`)
    ok(links[0].includes(`href="${sound}"`), `${label}: the author links to the sound`)
    ok(links[1].includes(`href="${licence}"`), `${label}: the licence links to its deed`)

    for (const attributes of links) {
      match(attributes, /target="_blank"/)
      match(attributes, /rel="noopener noreferrer"/)
      doesNotMatch(attributes, /tabindex="-1"/)
    }
  }
})

test('robots.txt allows crawlers and names the sitemap; sitemap.xml lists only the home page; both are prerendered', () => {
  const read = (name: string) => readFileSync(new URL(`../../.next/server/app/${name}.body`, import.meta.url), 'utf8')
  const origin = new URL(builtSiteUrl).origin

  match(read('robots.txt'), /User-Agent: \*\s+Allow: \//i)
  match(read('robots.txt'), new RegExp(`Sitemap: ${origin}/sitemap\\.xml`))
  deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]), [`${origin}/`])
})

test('the h1 and every h2 carry their words as real text, and the pixel svg is hidden from assistive tech', () => {
  const textOf = (tag: string) => [...html.matchAll(new RegExp(`<${tag}[ >].*?</${tag}>`, 'gs'))].map((m) => m[0].replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())

  deepEqual(textOf('h1'), [profile.name])
  deepEqual(textOf('h2'), ['Selected work', 'Experience', 'Tech stack', 'Education', 'Get in touch'])
  doesNotMatch(html, /<svg[^>]*class="letters"[^>]*role="img"/)
  ok([...html.matchAll(/<svg[^>]*class="letters"[^>]*>/g)].every((m) => /aria-hidden="true"/.test(m[0])))
})

test('the page holds one JSON-LD Person built from the Profile and the skills, with no email or CV link', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => m[1])

  equal(blocks.length, 1, 'exactly one JSON-LD block')
  doesNotMatch(blocks[0], /</, 'an unescaped < in the JSON-LD')
  const person = JSON.parse(blocks[0])

  equal(person['@type'], 'Person')
  equal(person.name, profile.name)
  equal(new URL(person.url).origin, new URL(builtSiteUrl).origin)
  ok(!blocks[0].includes(profile.email), 'the email is in the JSON-LD')
  ok(!blocks[0].includes(profile.cv), 'the CV link is in the JSON-LD')
})

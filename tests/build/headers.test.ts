import { deepEqual, ok } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

type HeaderRule = { headers: { key: string; value: string }[]; regex: string }

const manifest = JSON.parse(readFileSync(new URL('../../.next/routes-manifest.json', import.meta.url), 'utf8')) as { headers: HeaderRule[] }

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
}

const routes = ['/', '/api/contact', '/icon.svg', '/apple-icon', '/opengraph-image', '/manifest.webmanifest', '/robots.txt', '/sitemap.xml', '/_next/static/chunks/app.js', '/sounds/purr.mp3', '/no-such-page']

const headersOf = (path: string) =>
  Object.fromEntries(manifest.headers.filter(({ regex }) => new RegExp(regex).test(path)).flatMap(({ headers }) => headers.map(({ key, value }) => [key, value])))

test('every route answers with the security headers', () => {
  for (const path of routes) {
    const headers = headersOf(path)

    deepEqual(Object.fromEntries(Object.keys(securityHeaders).map((key) => [key, headers[key]])), securityHeaders, path)
    for (const feature of ['camera', 'microphone', 'geolocation']) ok(headers['Permissions-Policy']?.includes(`${feature}=()`), `${path} allows ${feature}`)
  }
})

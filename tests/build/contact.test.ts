import { doesNotMatch, equal, match, ok } from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'vitest'

// The build must run with these values in SMTP_USER, SMTP_PASS and SMTP_TO, or the check proves nothing.
const testMailConfig = ['qa-sender@example.test', 'qa-app-password-0000', 'qa-recipient@example.test']

const next = new URL('../../.next/', import.meta.url)
const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, next), 'utf8')) as Record<string, unknown>
const filesIn = (dir: string) =>
  readdirSync(new URL(dir, next), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const path = `${entry.parentPath}/${entry.name}`

      return { path, text: readFileSync(path, 'utf8') }
    })

const browserFiles = filesIn('static/')
const serverFiles = filesIn('server/')

test('/ is prerendered as static and the contact route is dynamic', () => {
  const prerendered = readJson('prerender-manifest.json').routes as Record<string, unknown>

  ok('/' in prerendered, '/ is not prerendered')
  ok(!('/api/contact' in prerendered), 'the contact route is prerendered')
  equal((readJson('app-path-routes-manifest.json') as Record<string, string>)['/api/contact/route'], '/api/contact')
  ok(existsSync(new URL('server/app/api/contact/route.js', next)), 'the route handler is not built')
  ok(!existsSync(new URL('server/app/api/contact.body', next)), 'the route has a static answer')
})

test('the mail library is in the server build and in no file sent to the browser', () => {
  const serverOnly = [/nodemailer/i, /SMTP_/, /\[ConfigService\]/]

  for (const marker of serverOnly) ok(serverFiles.some(({ text }) => marker.test(text)), `no server file holds ${marker} — the marker in this test is stale`)

  for (const { path, text } of browserFiles) {
    for (const marker of serverOnly) doesNotMatch(text, marker, `${path} holds ${marker}`)
  }
})

test('the mail configuration of the build is in no browser file and no prerendered output', () => {
  const html = readFileSync(new URL('server/app/index.html', next), 'utf8')

  for (const value of testMailConfig) {
    ok(!html.includes(value), `the prerendered page holds ${value}`)
    for (const { path, text } of [...browserFiles, ...serverFiles]) ok(!text.includes(value), `${path} holds ${value}`)
  }
})

const contactForm = /<form [^>]*aria-label="Send a message"[^>]*>(.*?)<\/form>/s

test('the form ships inert, labelled and with a hidden honeypot', () => {
  const html = readFileSync(new URL('server/app/index.html', next), 'utf8')
  const form = html.match(contactForm)

  ok(form, 'the contact form is not in the prerendered page')
  doesNotMatch(form[0], /<form[^>]*\b(action|method)=/, 'the form has a native action or method')
  match(form[1], /<button (?=[^>]*\btype="submit")(?=[^>]*\bdisabled="")[^>]*>Ping me<\/button>/, 'Ping me is not disabled before the page is interactive')
  for (const field of ['name', 'email', 'message']) match(form[1], new RegExp(`<label for="contact-${field}"[ >]`), `${field} has no label`)
  const trap = form[1].match(/<div [^>]*aria-hidden="true">(?:(?!<\/div>).)*?(<input [^>]*>)/s)?.[1] ?? ''

  for (const attribute of ['id="contact-trap"', 'name="website"', 'tabindex="-1"', 'autoComplete="off"']) ok(trap.includes(attribute), `the honeypot lacks ${attribute}`)
  match(form[1], /id="contactStatus"[^>]* role="status" aria-live="polite"/)
  ok(html.indexOf('id="copy"') < html.indexOf('aria-label="Send a message"'), 'the copy-email button is not kept before the form')
})

test('the form prerenders empty: no kept draft, no field note and no status before the page is interactive', () => {
  const html = readFileSync(new URL('server/app/index.html', next), 'utf8')
  const form = html.match(contactForm)?.[1] ?? ''

  for (const field of ['name', 'email']) match(form, new RegExp(`<input [^>]*\\bid="contact-${field}"[^>]* value=""/>`), `${field} is not empty`)
  match(form, /<textarea [^>]*\bid="contact-message"[^>]*><\/textarea>/, 'the message is not empty')
  doesNotMatch(form, /id="contact-[a-z]+-error"/, 'a field note is prerendered')
  match(form, /<p id="contactStatus"[^>]* role="status" aria-live="polite"><\/p>/, 'the status line is not empty')
})

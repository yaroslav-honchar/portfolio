import { equal, throws } from 'node:assert/strict'
import { test } from 'vitest'

import { resolveSiteUrl } from './site'

test('an unset SITE_DOMAIN falls back to localhost when there is no Vercel environment', () => {
  equal(resolveSiteUrl({}), 'http://localhost:3000')
})

test('an unset SITE_DOMAIN falls back to the Vercel deployment host in a preview build', () => {
  equal(resolveSiteUrl({ VERCEL_ENV: 'preview', VERCEL_URL: 'portfolio-git-x.vercel.app' }), 'https://portfolio-git-x.vercel.app')
  equal(resolveSiteUrl({ VERCEL_ENV: 'preview' }), 'http://localhost:3000')
})

test('an unset SITE_DOMAIN fails a Vercel production build', () => {
  throws(() => resolveSiteUrl({ VERCEL_ENV: 'production', VERCEL_URL: 'portfolio.vercel.app' }), /SITE_DOMAIN is not set/)
  throws(() => resolveSiteUrl({ VERCEL_ENV: 'production', SITE_DOMAIN: '' }), /SITE_DOMAIN is not set/)
})

test('SITE_DOMAIN must be a bare domain', () => {
  const invalid = ['https://www.example.com', 'http://localhost', 'www.example.com/blog', 'www.example.com:8080', 'www.example.com?a=1', 'exa mple.com', 'not a domain', 'a..com', '']

  for (const value of invalid.filter(Boolean)) throws(() => resolveSiteUrl({ SITE_DOMAIN: value }), /SITE_DOMAIN must be a bare domain/, value)
})

test('a bare domain gets https and becomes an origin', () => {
  equal(resolveSiteUrl({ SITE_DOMAIN: 'www.example.com' }), 'https://www.example.com')
  equal(resolveSiteUrl({ SITE_DOMAIN: 'WWW.Example.com', VERCEL_ENV: 'production' }), 'https://www.example.com')
})

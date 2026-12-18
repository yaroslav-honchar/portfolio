import { equal, ok } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

import { cn } from './classNames'

test('keeps only the later of two classes that set one style', () => {
  equal(cn('p-2', 'p-4'), 'p-4')
  equal(cn('text-ink', 'text-accent'), 'text-accent')
  equal(cn('max-tablet:pt-2', 'max-tablet:pt-4'), 'max-tablet:pt-4')
})

test('keeps colour tokens next to size and width classes', () => {
  equal(cn('text-ink', 'text-sm'), 'text-ink text-sm')
  equal(cn('border-t-2', 'border-t-ink'), 'border-t-2 border-t-ink')
  equal(cn('bg-pad', 'text-on-accent'), 'bg-pad text-on-accent')
})

test('keeps arbitrary values, variants and marker classes in order', () => {
  equal(cn('pb-[5.25rem]', 'max-tablet:pt-2', '[&_svg]:size-4.5'), 'pb-[5.25rem] max-tablet:pt-2 [&_svg]:size-4.5')
  equal(cn('sign', 'still', 'note', 'z'), 'sign still note z')
})

test('skips falsy parts', () => {
  equal(cn('a', false, null, undefined, '', 'b'), 'a b')
})

test('treats the project font-size tokens as sizes, not colours', () => {
  equal(cn('text-control', 'text-on-accent'), 'text-control text-on-accent')
  equal(cn('text-control', 'text-hint'), 'text-hint')
  equal(cn('shadow-pixel', 'shadow-pixel-sm'), 'shadow-pixel-sm')
  equal(cn('rounded-control', 'rounded-dialog'), 'rounded-dialog')
})

const themeTokens = (group: 'text' | 'shadow' | 'radius') => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')

  return [...css.matchAll(new RegExp(`^\\s*--${group}-([\\w-]+):`, 'gm'))].map(([, name]) => name).filter((name) => !name.includes('--'))
}

test('merges every @theme font-size token as a size, not a colour', () => {
  const tokens = themeTokens('text')

  ok(tokens.length > 0)
  tokens.forEach((token) => {
    equal(cn(`text-${token}`, 'text-on-accent'), `text-${token} text-on-accent`)
    equal(cn(`text-${token}`, 'text-sm'), 'text-sm')
    equal(cn('text-sm', `text-${token}`), `text-${token}`)
  })
})

test('merges every @theme shadow token as a shadow, not a colour', () => {
  const tokens = themeTokens('shadow')

  ok(tokens.length > 0)
  tokens.forEach((token) => {
    equal(cn(`shadow-${token}`, 'shadow-ink'), `shadow-${token} shadow-ink`)
    equal(cn(`shadow-${token}`, 'shadow-sm'), 'shadow-sm')
    equal(cn('shadow-sm', `shadow-${token}`), `shadow-${token}`)
  })
})

test('merges every @theme radius token as a radius', () => {
  const tokens = themeTokens('radius')

  ok(tokens.length > 0)
  tokens.forEach((token) => {
    equal(cn(`rounded-${token}`, 'rounded-sm'), 'rounded-sm')
    equal(cn('rounded-sm', `rounded-${token}`), `rounded-${token}`)
    equal(cn(`rounded-${token}`, 'rounded-t-sm'), `rounded-${token} rounded-t-sm`)
  })
})

test('lets one font-size token replace another', () => {
  equal(cn('text-control', 'text-control-sm'), 'text-control-sm')
  equal(cn('text-label', 'text-hint'), 'text-hint')
})

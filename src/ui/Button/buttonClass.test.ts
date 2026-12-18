import { equal, match, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { buttonClassName } from './buttonClass'

test('buttonClassName gives the link variant no frame, shadow, lift or size', () => {
  const classes = buttonClassName({ variant: 'link' })

  ok(classes.includes('hover:decoration-accent'))
  equal(/pixel-lift|shadow-pixel|border-2|h-1[02]/.test(classes), false)
})

test('buttonClassName appends the placement className', () => {
  match(buttonClassName({ variant: 'link' }, 'ml-2'), / ml-2$/)
})

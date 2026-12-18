import type { IconName } from '@/ui/Icon'

import { caseList } from '@/content'

import type { DeskHint } from '../model/DeskScene'

export const DESK_DEFAULT_HINT = 'Drag to spin · Tap things, they react'

export const DESK_TOUCH_HINT = 'Hold to spin · Tap things, they react'

const DESK_CASE_KEYS = `1–${caseList.length}`

export const DESK_FOCUS_HINT = `←→↑↓ turn · Home reset · Enter play · ${DESK_CASE_KEYS} case`

export const DESK_FOCUS_HINT_SHORT = `←→↑↓ turn · Enter play · ${DESK_CASE_KEYS} case`

export const DESK_LABEL = `3D pixel workstation. Arrow keys turn the desk, Home resets the view, Enter or Space plays the game on the monitor, and ${DESK_CASE_KEYS} opens a case.`

export const DESK_HINTS: Record<DeskHint, string> = {
  computer: 'Play a game. I won’t tell your boss',
  mouse: 'Lost? This puts the desk back',
  plant: 'Be nice, it’s still growing',
  mugByDay: 'Coffee? Night shift is calling',
  mugByNight: 'Last sip, then it’s morning',
  cat: 'Pet the cat. You know you want to',
  keyboard: 'Every key has a story',
  purr: 'Purr... You’re hired',
  sprout: 'Hello, little sprout!',
  nightShift: 'Night shift. The cat clocked out',
  daylight: 'Morning. The cat is back on duty',
  viewReset: 'Good as new',
}

export const DESK_HINT_FACES: Partial<Record<DeskHint, IconName>> = { purr: 'catPleased', nightShift: 'catAsleep' }

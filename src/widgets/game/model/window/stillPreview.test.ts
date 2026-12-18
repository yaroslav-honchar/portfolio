import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { choosePlay, initialStillPreview, isStillPreview, syncStillPreview } from './stillPreview'

test('without a reduced-motion preference the window never shows the preview', () => {
  const opened = syncStillPreview(initialStillPreview, true, false)

  equal(isStillPreview(opened), false)
})

test('with the preference an opening starts on the preview', () => {
  equal(isStillPreview(initialStillPreview), false)
  equal(isStillPreview(syncStillPreview(initialStillPreview, true, true)), true)
})

test('the preference is decided as the window opens, not while it stays open', () => {
  const opened = syncStillPreview(initialStillPreview, true, true)

  equal(syncStillPreview(opened, true, false), opened)
  const openedFree = syncStillPreview(initialStillPreview, true, false)

  equal(isStillPreview(syncStillPreview(openedFree, true, true)), false)
})

test('each opening reads the preference again until "Play anyway"', () => {
  const closed = syncStillPreview(syncStillPreview(initialStillPreview, true, true), false, true)

  equal(closed.opensStill, null)
  equal(isStillPreview(syncStillPreview(closed, true, false)), false)
  equal(isStillPreview(syncStillPreview(closed, true, true)), true)
})

test('"Play anyway" ends the preview and lasts for later openings of the visit', () => {
  const played = choosePlay(syncStillPreview(initialStillPreview, true, true))

  equal(isStillPreview(played), false)
  const reopened = syncStillPreview(syncStillPreview(played, false, true), true, true)

  equal(isStillPreview(reopened), false)
})

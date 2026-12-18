import { deepEqual, equal, notDeepEqual, ok, throws } from 'node:assert/strict'
import { test } from 'vitest'

import { pixelWord } from '@/lib/pixel'

import { buildDesk, DeskRole, faces, paintDesk, palette } from './desk'

test('every face renders all six desk hit areas', () => {
  for (const face of faces) {
    const frame = paintDesk(buildDesk('asleep', { face }), 320, 256, 0.46, 0.405)

    equal(frame.pixels.length, 320 * 256 * 4)
    for (const id of Object.values(DeskRole)) ok(frame.ids.includes(id), `${face}: missing hit area ${id}`)
  }
})

test('the code screen replaces the face, and the steam rises over the mug', () => {
  const glow = (state: Parameters<typeof buildDesk>[1]) => buildDesk('awake', state).filter((box) => box.part === 'Computer' && box.c === palette.mint && box.z === 18.5)
  const steam = (rise: number | null) => buildDesk('awake', { steam: [rise] }).filter((box) => box.part === 'Mug' && box.y > 11)

  equal(glow({ code: { line: 0, isCursorOn: true } }).length, 0)
  const bars = (line: number) => buildDesk('awake', { code: { line, isCursorOn: false } }).filter((box) => box.part === 'Computer' && box.z === 18.45).map(({ x, y, w, c }) => `${x},${y},${w},${c}`)

  ok(bars(0).length > 0)
  notDeepEqual(bars(1), bars(0), 'the lines move up')
  equal(buildDesk('awake').filter((box) => box.z === 18.45).length, 0)
  equal(steam(null).length, 0)
  equal(steam(0).length, 1)
  ok(steam(4)[0].y > steam(0)[0].y)
})

test('pressed key lifts only the chosen key', () => {
  const idle = buildDesk('asleep').filter((b) => b.role === 10)
  const pressed = buildDesk('asleep', { activeKey: 0 }).filter((b) => b.role === 10)

  ok(pressed.every((b, i) => b.y < idle[i].y))
})

test('pixel font builds every heading and rejects unknown glyphs', () => {
  for (const word of ['yh/dev', 'Yaroslav', 'Honchar', 'Selected work', 'Experience', 'Tech stack', 'Get in touch'])
    ok(pixelWord(word).path.length > 0)
  throws(() => pixelWord('Q'), /no glyph/)
})

test('the default face has no cheeks and nothing on the desk is drawn in the old heart or cheek colours', () => {
  for (const pose of ['awake', 'asleep', 'smile'] as const)
    for (const box of buildDesk(pose)) ok(!['ff926c', 'ff967a'].includes(box.c), `${box.part} box in ${box.c}`)
  const glow = buildDesk('awake').filter((box) => box.part === 'Computer' && box.c === palette.mint && box.z === 18.5)

  equal(glow.length, 9, 'face: two eyes of three runs each, the mouth of three runs')
})

const mugSignRows = () => {
  const sign = buildDesk('awake').filter((box) => box.part === 'Mug' && box.c === palette.milk && box.d === 0.18)
  const size = Math.min(...sign.map((box) => box.h))
  const top = Math.max(...sign.map((box) => box.y))
  const left = Math.min(...sign.map((box) => box.x - box.w / 2))
  const rows: string[][] = []

  for (const box of sign) {
    const row = Math.round((top - box.y) / size)

    rows[row] ??= []
    for (let column = Math.round((box.x - box.w / 2 - left) / size); column < Math.round((box.x + box.w / 2 - left) / size); column++) rows[row][column] = '#'
  }

  return rows.map((row) => Array.from(row, (cell) => cell ?? '.').join(''))
}

test('the mug carries a </> sign drawn in whole cells', () => {
  deepEqual(mugSignRows(), ['......#', '..#...#.#', '.#...#...#', '#....#....#', '.#...#...#', '..#.#...#', '....#'])
})

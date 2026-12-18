import { crc32, inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

import { pngDataUri } from './pngDataUri'

type Chunk = { type: string; data: Buffer; crc: number }

const decode = (uri: string) => {
  const png = Buffer.from(uri.replace('data:image/png;base64,', ''), 'base64')
  const chunks: Chunk[] = []

  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at)
    const type = png.toString('ascii', at + 4, at + 8)

    chunks.push({ type, data: png.subarray(at + 8, at + 8 + length), crc: png.readUInt32BE(at + 8 + length) })
    at += length + 12
  }

  return { signature: [...png.subarray(0, 8)], chunks }
}

// Two pixels: opaque red, then half-transparent blue.
const image = { pixels: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 128]), width: 2, height: 1 }

describe('pngDataUri', () => {
  it('writes the PNG signature and the IHDR, IDAT, IEND chunks, each with a valid CRC', () => {
    const { signature, chunks } = decode(pngDataUri(image))

    expect(signature).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect(chunks.map(({ type }) => type)).toEqual(['IHDR', 'IDAT', 'IEND'])
    for (const { type, data, crc } of chunks) expect(crc).toBe(crc32(Buffer.concat([Buffer.from(type), data])))
  })

  it('declares an 8-bit RGBA image of the given size', () => {
    const header = decode(pngDataUri(image)).chunks[0].data

    expect([header.readUInt32BE(0), header.readUInt32BE(4), ...header.subarray(8)]).toEqual([2, 1, 8, 6, 0, 0, 0])
  })

  it('stores each row unfiltered, alpha included', () => {
    const raw = inflateSync(decode(pngDataUri(image)).chunks[1].data)

    expect([...raw]).toEqual([0, 255, 0, 0, 255, 0, 0, 255, 128])
  })

  it('repeats every pixel scale × scale times at a whole-number scale', () => {
    const { chunks } = decode(pngDataUri(image, 2))
    const raw = [...inflateSync(chunks[1].data)]
    const row = [0, 255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 128, 0, 0, 255, 128]

    expect([chunks[0].data.readUInt32BE(0), chunks[0].data.readUInt32BE(4)]).toEqual([4, 2])
    expect(raw).toEqual([...row, ...row])
  })
})

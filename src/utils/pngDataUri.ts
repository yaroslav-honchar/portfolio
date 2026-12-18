import { crc32, deflateSync } from 'node:zlib'

export type RgbaImage = { pixels: Uint8Array | Uint8ClampedArray; width: number; height: number }

const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

// 8-bit RGBA, no interlace.
const rgbaHeader = [8, 6, 0, 0, 0]

// A whole-number `scale` repeats every pixel scale × scale times, so pixel art stays crisp.
export const pngDataUri = ({ pixels, width, height }: RgbaImage, scale = 1) => {
  const rowBytes = width * scale * 4
  const raw = Buffer.alloc((rowBytes + 1) * height * scale)

  for (let y = 0; y < height * scale; y++) {
    const rowStart = y * (rowBytes + 1) + 1

    for (let x = 0; x < width * scale; x++) {
      const from = (Math.floor(x / scale) + Math.floor(y / scale) * width) * 4

      raw.set(pixels.subarray(from, from + 4), rowStart + x * 4)
    }
  }

  const header = Buffer.alloc(13)

  header.writeUInt32BE(width * scale, 0)
  header.writeUInt32BE(height * scale, 4)
  header.set(rgbaHeader, 8)
  const png = Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])

  return `data:image/png;base64,${png.toString('base64')}`
}

const chunk = (type: string, data: Buffer) => {
  const length = Buffer.alloc(4)
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)

  length.writeUInt32BE(data.length)
  crc.writeUInt32BE(crc32(typeAndData))
  return Buffer.concat([length, typeAndData, crc])
}

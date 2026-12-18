type Rgb = readonly [number, number, number]

export const parseColor = (hex: string, backdrop?: string): Rgb => {
  const digits = hex.replace('#', '')
  const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits

  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(full)) throw new Error(`Not a hex colour: ${hex}`)
  const channels = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
  const alpha = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1

  if (alpha === 1) return [channels[0], channels[1], channels[2]]
  if (!backdrop) throw new Error(`Translucent colour ${hex} needs a backdrop`)
  const below = parseColor(backdrop)

  return [0, 1, 2].map((i) => Math.round(channels[i] * alpha + below[i] * (1 - alpha))) as unknown as Rgb
}

const luminance = ([r, g, b]: Rgb) => {
  const linear = [r, g, b].map((v) => {
    const c = v / 255

    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

export const contrastRatio = (a: string, b: string, backdrop?: string): number => {
  const [hi, lo] = [luminance(parseColor(a, backdrop)), luminance(parseColor(b, backdrop))].sort((x, y) => y - x)

  return (hi + 0.05) / (lo + 0.05)
}

export const plantWiggleMs = 1100

// Centimetres at the top leaves.
export const plantSwayLimit = 2.5

const periodMs = 360
const decayMs = 300

export const plantSway = (msAgo: number): number => {
  if (!(msAgo > 0 && msAgo < plantWiggleMs)) return 0
  const sway = plantSwayLimit * Math.exp(-msAgo / decayMs) * Math.sin((2 * Math.PI * msAgo) / periodMs)

  return Math.round(sway * 2) / 2 || 0
}

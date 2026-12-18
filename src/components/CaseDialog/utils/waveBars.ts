export type WaveBar = { height: number; delay: number }

// No randomness: the server and the client must render the same markup.
export const waveBars = (count: number): WaveBar[] =>
  Array.from({ length: count }, (_, i) => ({
    height: 9 + (Math.sin(i * 42) + 1) * 25 + Math.cos(i * 13.4) * 7,
    delay: (-i % 5) * 0.1,
  }))

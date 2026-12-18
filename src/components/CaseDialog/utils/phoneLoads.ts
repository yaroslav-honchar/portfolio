// One tick is 100 ms of the demo; `before` takes all the ticks, `after` a quarter fewer.
export const LOAD_TICKS = 24

export type PhoneLoad = {
  name: 'before' | 'after'
  // The tick at which each screen block appears: header, image, then the list rows.
  arrivals: number[]
}

export const phoneLoads: PhoneLoad[] = [
  { name: 'before', arrivals: [3, 6, 13, 15, 24] },
  { name: 'after', arrivals: [3, 6, 10, 14, 18] },
]

export const blocksShown = ({ arrivals }: PhoneLoad, tick: number) => arrivals.filter((arrival) => arrival <= tick).length

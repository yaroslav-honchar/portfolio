// Illustrative bids, one per demo step; the countdown shows the steps left and the auction ends after the last bid.
export const AUCTION_BIDS = [40, 45, 55, 60, 75]

export const auctionAt = (step: number) => {
  const last = AUCTION_BIDS.length

  return { bid: AUCTION_BIDS[Math.min(step, last - 1)], secondsLeft: Math.max(last - step, 0), isSold: step >= last }
}

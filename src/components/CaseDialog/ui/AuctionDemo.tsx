import { cn } from '@/utils/classNames'

import { useDemoStep } from '../hooks/useDemoStep'
import { AUCTION_BIDS, auctionAt } from '../utils/auctionAt'

const DEMO_STEP_MS = 600

const card = 'bg-demo-paper border-3 rounded-[8px] shadow-[4px_4px_0_var(--color-demo-ink)]'

type AuctionDemoProps = { reduce: boolean }

export const AuctionDemo = ({ reduce }: AuctionDemoProps) => {
  const step = useDemoStep(AUCTION_BIDS.length, DEMO_STEP_MS, reduce)

  const { bid, secondsLeft, isSold } = auctionAt(step)

  return (
    <div className="flex items-center gap-3">
      <div className={cn('grid gap-1.5 w-[92px] p-1.5', card)}>
        <span className="grid place-items-center h-[52px] bg-demo-chip border-2 rounded-[4px]">
          <svg viewBox="0 0 10 10" className="size-7 fill-current" aria-hidden="true">
            <path d="M3 0h4v1h1v2H7V1H3v2H2V1h1zM1 3h8v7H1z" />
          </svg>
        </span>
        <i className="h-1.5 bg-demo-wave" />
        <i className="h-1.5 w-3/5 bg-demo-wave" />
      </div>
      <div className={cn('grid gap-1.5 w-[136px] p-2.5 text-[.8rem]/[1.3]', card)}>
        <span className="flex items-center justify-between">
          <strong>Auction</strong>
          <span className="px-1 bg-demo-chip border-2 rounded-[4px] tabular-nums">0:0{secondsLeft}</span>
        </span>
        <span className="flex items-baseline justify-between">
          <span className="font-medium">Bid</span>
          <strong key={bid} className="text-[1.1rem] animate-[appear_.24s_both]">${bid}</strong>
        </span>
        {isSold ? (
          <span className="bg-demo-ink text-demo-paper text-center border-2 rounded-[5px] animate-[appear_.24s_both]">Sold</span>
        ) : (
          <span className="bg-demo-card text-center border-2 rounded-[5px]">Place bid</span>
        )}
      </div>
    </div>
  )
}

'use client'

import { useLayoutEffect, useRef, type MouseEvent } from 'react'

import { Button } from '@/ui/Button'

import type { GameResult } from '../model/field/Game'

import { drawLogoTile, fitLogoTile } from '../model/field/draw'
import { logoColor, logoGrey, logoPixels, logoSprite } from '../model/field/logos'
import { stackCount, stackTiles } from '../model/field/yourStack'
import { screenPalette } from '../model/window/monitor'

const tileSize = 32

export type YourStackPlacement = 'glass' | 'under' | 'phone'

const root = 'grid max-w-full bg-screen-panel text-screen-ink border-screen-ink pointer-events-auto'
const rootUnder = `${root} gap-[10px] px-[12px] py-[10px] border-2`
const title = 'm-0 font-mono font-bold text-screen-ink tracking-[-.055em]'
const text = 'm-0 font-mono font-semibold'
const logos = 'flex-wrap justify-center m-0 list-none bg-screen border-screen-ink'
const tile = 'grid place-items-center'

const under = {
  root: rootUnder,
  title: `${title} text-[length:1.05rem]/[1.22]`,
  text: `${text} text-[length:.85rem]/[1.5]`,
  logos: `${logos} flex gap-[6px] p-2 border-2`,
  tile: `${tile} p-[2px] border-2`,
}

const looks = {
  glass: {
    root: `${root} gap-[calc(var(--k)*5px)] px-[calc(var(--k)*7px)] py-[calc(var(--k)*5px)] border-[length:calc(var(--k)*1px)]`,
    title: `${title} text-[length:max(1.05rem,calc(var(--k)*7px))]/[1.22]`,
    text: `${text} text-[length:max(.85rem,calc(var(--k)*5px))]/[1.5]`,
    logos: `${logos} grid grid-cols-[repeat(8,auto)] gap-[calc(var(--k)*2px)] p-[calc(var(--k)*3px)] border-[length:calc(var(--k)*1px)]`,
    tile: `${tile} p-[calc(var(--k)*1px)] border-[length:calc(var(--k)*1px)]`,
  },
  under,
  phone: { ...under, root: `${rootUnder} max-h-full overflow-y-auto overscroll-contain touch-pan-y` },
} as const satisfies Record<YourStackPlacement, typeof under>

const head = 'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-[.3rem]'
const scores = 'flex flex-wrap gap-x-4 gap-y-[.2rem] text-screen-muted'
const foot = 'flex flex-wrap items-center justify-between gap-x-[1.2rem] gap-y-[.6rem]'
const link = '[text-decoration:underline_2px_var(--accent)] underline-offset-4 hover:text-accent'

type YourStackProps = {
  result: GameResult
  stackHref: string
  placement: YourStackPlacement
  // CSS px per logo pixel.
  logoScale?: number
  onFollowLink: () => void
  onPlayAgain: () => void
}

export const YourStack = ({
  result,
  stackHref,
  placement,
  logoScale,
  onFollowLink,
  onPlayAgain,
}: YourStackProps) => {
  const listRef = useRef<HTMLUListElement>(null)
  const tiles = stackTiles(result.stack)
  const look = looks[placement]

  useLayoutEffect(() => {
    const grey = logoGrey(screenPalette)
    const fit = fitLogoTile(logoScale ? logoPixels * logoScale : tileSize, devicePixelRatio)
    const canvases = listRef.current!.querySelectorAll('canvas')

    stackTiles(result.stack).forEach(({ technology, isHighlighted }, i) => {
      const canvas = canvases[i]
      const context = canvas?.getContext('2d')

      if (!context) return
      canvas.width = fit.size
      canvas.height = fit.size
      canvas.style.width = canvas.style.height = `${fit.cssSize}px`
      const art = logoSprite(technology)

      drawLogoTile(context, art.mask, isHighlighted ? logoColor(art.brand, screenPalette) : grey, fit.scale)
    })
  }, [result.stack, logoScale])

  const followLink = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    onFollowLink()
  }

  return (
    <section className={look.root} aria-labelledby="yourStackTitle">
      <div className={head}>
        <h2 id="yourStackTitle" className={look.title}>Your stack</h2>
        {/* Elsewhere the field stays in sight and says it. */}
        {placement === 'glass' && <p className={look.text}>{result.ending}</p>}
        <p className={`${look.text} ${scores}`}>
          <span>score {result.score}</span>
          <span>best {result.best}</span>
          <span>{stackCount(result.stack)}</span>
        </p>
      </div>
      <ul className={look.logos} ref={listRef}>
        {tiles.map(({ technology, isHighlighted, label }) => (
          <li key={technology} className={`${look.tile} ${isHighlighted ? 'border-solid border-screen-ink' : 'border-dashed border-screen-muted'}`} title={label}>
            <canvas className="block cursor-default [image-rendering:pixelated]" width={logoPixels} height={logoPixels} aria-hidden="true" />
            <span className="srOnly">{label}</span>
          </li>
        ))}
      </ul>
      <div className={foot}>
        <p className={look.text}>
          Yaroslav works with all of them. <a className={link} href={stackHref} onClick={followLink}>See his stack</a>
        </p>
        <Button variant="primary" size="sm" onClick={onPlayAgain}>
          Play again
        </Button>
      </div>
    </section>
  )
}

'use client'

import type { ReactNode } from 'react'

import { Dialog } from '@/ui/Dialog'
import { Icon } from '@/ui/Icon'
import { IconButton } from '@/ui/IconButton'

import { useMenuPanel } from '../hooks/useMenuPanel'

type MenuPanelProps = { children: ReactNode; tools: ReactNode }

const toggle = 'tablet:hidden max-tablet:w-9 max-tablet:h-11'
const toggleLines = 'max-tablet:block max-tablet:h-0.75 max-tablet:w-[23px] max-tablet:bg-current max-tablet:shadow-[0_7px,0_-7px]'

const panel =
  'inset-y-0 right-0 left-auto w-[min(80%,320px)] max-w-none h-auto max-h-none m-0 border-0 border-l-2 border-ink rounded-none bg-bg shadow-pixel-side overflow-y-auto backdrop:bg-scrim backdrop:backdrop-filter-none open:motion-safe:animate-[menuIn_.22s_ease-out] open:backdrop:motion-safe:animate-[scrimIn_.22s_ease-out] [&[open].closing]:motion-safe:animate-[menuOut_.2s_ease-in_forwards] [&[open].closing]:backdrop:motion-safe:animate-[scrimOut_.2s_ease-in_forwards]'

const nav =
  'flex flex-col items-start gap-[.4rem] mt-[1.2rem] font-mono font-semibold text-[1.05rem]/[normal] [&_a]:py-[.55rem] [&_a]:after:bottom-[.55rem] [&_.letters]:block [--px:min(3px,.77vw)] [&_.letters]:h-[calc(var(--art-height)*var(--px))] [&_.letters]:w-auto'

export const MenuPanel = ({ children, tools }: MenuPanelProps) => {
  const { isOpen, toggleRef, dialogRef, open, requestClose, dialogProps } = useMenuPanel()

  return (
    <>
      <IconButton variant="bare" id="toggle" className={toggle} ref={toggleRef} aria-expanded={isOpen} aria-controls="menu" aria-label="Menu" onClick={open}>
        <i className={toggleLines} />
      </IconButton>
      <Dialog variant="plain" id="menu" className={panel} ref={dialogRef} aria-label="Site menu" {...dialogProps}>
        <div className="flex flex-col min-h-full pt-[11px] pr-[5.5vw] pb-8 pl-[1.6rem]">
          <IconButton size="lg" iconSize="sm" className="self-end" aria-label="Close menu" onClick={() => requestClose()}>
            <Icon name="close" />
          </IconButton>
          <nav aria-label="Sections" className={nav}>
            {children}
          </nav>
          <div className="flex mt-[1.6rem]">{tools}</div>
        </div>
      </Dialog>
    </>
  )
}

'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

import type { DeskPose } from '@/lib/pixel/desk'

export type DeskAnchor = {
  pose(): DeskPose
  setAway(isAway: boolean): void
}

type GameWindowContextValue = {
  gameOpen: boolean
  openGame: (opener: HTMLElement) => void
  gameClosed: () => void
  returnFocusTo: (target: HTMLElement) => void
  registerDesk: (desk: DeskAnchor) => () => void
  deskAnchor: () => DeskAnchor | null
}

const GameWindowContext = createContext<GameWindowContextValue | null>(null)

export const useGameWindow = () => {
  const ctx = useContext(GameWindowContext)

  if (!ctx) throw new Error('useGameWindow must be used inside <GameWindowProvider>')
  return ctx
}

type GameWindowProviderProps = { children: ReactNode }

export const GameWindowProvider = ({ children }: GameWindowProviderProps) => {
  const [gameOpen, setGameOpen] = useState(false)
  // The dialog's own focus restore is not enough: Safari does not focus a clicked button.
  const openerRef = useRef<HTMLElement | null>(null)
  const deskRef = useRef<DeskAnchor | null>(null)

  const openGame = useCallback((opener: HTMLElement) => {
    openerRef.current = opener
    setGameOpen(true)
  }, [])
  const gameClosed = useCallback(() => {
    setGameOpen(false)
    // A link's target is already being scrolled to by its own navigation.
    openerRef.current?.focus({ preventScroll: true })
  }, [])
  const returnFocusTo = useCallback((target: HTMLElement) => {
    openerRef.current = target
  }, [])
  const registerDesk = useCallback((desk: DeskAnchor) => {
    deskRef.current = desk

    return () => {
      if (deskRef.current === desk) deskRef.current = null
    }
  }, [])
  const deskAnchor = useCallback(() => deskRef.current, [])

  const value = useMemo(
    () => ({ gameOpen, openGame, gameClosed, returnFocusTo, registerDesk, deskAnchor }),
    [gameOpen, openGame, gameClosed, returnFocusTo, registerDesk, deskAnchor],
  )

  return <GameWindowContext.Provider value={value}>{children}</GameWindowContext.Provider>
}

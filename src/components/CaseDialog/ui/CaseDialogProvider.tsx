'use client'

import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'

import { caseList, type CaseSlug } from '@/content'
import { reportHeroEvent } from '@/lib/heroEvents'

import { CaseDialogContext } from '../hooks/useCaseDialog'

type CaseDialogProviderProps = { children: ReactNode }

export const CaseDialogProvider = ({ children }: CaseDialogProviderProps) => {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [current, setCurrent] = useState<CaseSlug>(caseList[0].slug)
  const openerRef = useRef<HTMLElement | null>(null)

  const openProject = useCallback((slug: CaseSlug, opener?: HTMLElement) => {
    if (opener) openerRef.current = opener
    setCurrent(slug)
    setDialogOpen(true)
  }, [])

  const dialogClosed = useCallback(() => {
    openerRef.current = null
    setDialogOpen(false)
    reportHeroEvent({ kind: 'case-close', slug: current })
  }, [current])

  const opener = useCallback(() => openerRef.current, [])

  const value = useMemo(
    () => ({ dialogOpen, current, openProject, dialogClosed, opener }),
    [dialogOpen, current, openProject, dialogClosed, opener],
  )

  return <CaseDialogContext.Provider value={value}>{children}</CaseDialogContext.Provider>
}
